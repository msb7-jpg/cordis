/**
 * @module cordis/daemon/ws/ws-handler
 * @description Manipulador de ciclo de vida das conexões WebSocket e sincronização reativa com a FSM e StageEngine.
 */

import { ForegroundLayerSchema, type ActionCommand, type FsmEngine, type ScreenState } from '@cordis/core';
import type { ActionNotifyPayload } from '@slices/automation/contracts/automation-contracts';
import type { LiturgyFile } from '@slices/liturgy/contracts/liturgy-schema';
import type { LiturgyRepository } from '@slices/liturgy/daemon/liturgy-repository';
import type { DisplayRepository } from '@slices/navigation';
import type { WsClientCounts } from '@slices/navigation/contracts/cli-contracts';
import type { LiveStageState, StageEngine } from '@slices/stage';
import type { Server, ServerWebSocket } from 'bun';
import type { Logger } from 'pino';

/**
 * Metadados vinculados a cada conexão WebSocket ativa.
 */
export interface WebSocketData {
  id: string;
  clientType: 'operator' | 'projector' | 'stage' | 'broadcast';
  isLoopback?: boolean;
}

interface WebSocketHandlerParams {
  fsm: FsmEngine;
  stageEngine?: StageEngine;
  displayRepo?: DisplayRepository;
  liturgyRepo?: LiturgyRepository;
  operatorSessionNonce?: string;
  logger: Logger;
}

type IncomingWsMessageType = 'DISPATCH' | 'MEDIA_PLAYBACK_COMMAND' | 'MEDIA_PLAYBACK_STATUS';

interface IncomingWsMessage {
  type?: IncomingWsMessageType;
  command?: ActionCommand;
}

/**
 * Cria a estrutura de handlers para conexões WebSocket gerenciadas pelo Bun.
 *
 * @param params - Instâncias da máquina de estados, motor de palco, display e logger Pino.
 * @returns Manipuladores de eventos de socket e função de vinculação à FSM.
 */
export function createWebSocketHandler(params: WebSocketHandlerParams) {
  const { fsm, stageEngine, displayRepo, liturgyRepo, operatorSessionNonce, logger } = params;
  let boundServer: Server<WebSocketData> | null = null;
  const activeClients = new Map<string, WebSocketData['clientType']>();

  function getClientCounts(): WsClientCounts {
    const counts: WsClientCounts = { total: 0, operator: 0, projector: 0, stage: 0, broadcast: 0 };
    for (const clientType of activeClients.values()) {
      counts.total += 1;
      counts[clientType] += 1;
    }
    return counts;
  }

  return {
    getClientCounts,
    websocket: {
      /**
       * Invocado quando um novo cliente WebSocket estabelece conexão.
       *
       * @param socket - Socket do cliente conectado.
       */
      open(socket: ServerWebSocket<WebSocketData>) {
        socket.subscribe('screen-state');
        activeClients.set(socket.data.id, socket.data.clientType);
        logger.info({ clientType: socket.data.clientType, id: socket.data.id }, 'Cliente WebSocket conectado');
        const canReceiveSessionNonce = socket.data.clientType === 'operator' && Boolean(socket.data.isLoopback);
        socket.send(
          JSON.stringify({
            type: 'SYNC_STATE',
            state: fsm.getState(),
            stageState: stageEngine?.getState(),
            projectorConfig: displayRepo?.getProjectorConfig(),
            globalTheme: displayRepo?.getGlobalTheme(),
            broadcastSettings: displayRepo?.getBroadcastSettings(),
            operatorSessionNonce: canReceiveSessionNonce ? operatorSessionNonce : undefined,
          }),
        );
      },

      /**
       * Invocado na recepção de mensagens de comando ou sincronização.
       *
       * @param socket - Socket do emissor da mensagem.
       * @param message - Conteúdo bruto recebido via rede.
       */
      message(socket: ServerWebSocket<WebSocketData>, message: string | Buffer) {
        try {
          const rawMessage = typeof message === 'string' ? message : new TextDecoder().decode(message);
          const parsedData = JSON.parse(rawMessage) as IncomingWsMessage;

          if (parsedData.type === 'DISPATCH' && parsedData.command) {
            if (socket.data.clientType !== 'operator' || !socket.data.isLoopback) {
              logger.warn(
                { clientType: socket.data.clientType, isLoopback: Boolean(socket.data.isLoopback) },
                'Comando WS DISPATCH recusado para cliente sem privilégio de operador local',
              );
              return;
            }
            if (parsedData.command.type === 'PRESENT_ITEM') {
              const parsedFg = ForegroundLayerSchema.safeParse(parsedData.command.foreground);
              if (!parsedFg.success) {
                logger.warn(
                  { error: parsedFg.error.message },
                  'Comando WS PRESENT_ITEM recusado por foreground inválido',
                );
                return;
              }
            }
            fsm.dispatch(parsedData.command);
          } else if (parsedData.type === 'MEDIA_PLAYBACK_COMMAND' || parsedData.type === 'MEDIA_PLAYBACK_STATUS') {
            if (boundServer) {
              boundServer.publish('screen-state', rawMessage);
            } else {
              socket.publish('screen-state', rawMessage);
            }
          }
        } catch (error) {
          logger.error({ error }, 'Erro ao processar mensagem WebSocket');
        }
      },

      /**
       * Invocado quando uma conexão WebSocket é encerrada.
       *
       * @param socket - Socket do cliente que desconectou.
       */
      close(socket: ServerWebSocket<WebSocketData>) {
        activeClients.delete(socket.data.id);
        logger.info({ clientType: socket.data.clientType, id: socket.data.id }, 'Cliente WebSocket desconectado');
      },
    },

    /**
     * Publica um toast global (`OPERATOR_TOAST`) para os clientes conectados ao canal `screen-state`.
     *
     * @param toastPayload - Título, descrição opcional e variante semântica da notificação.
     */
    publishOperatorToast(toastPayload: ActionNotifyPayload) {
      if (!boundServer) return;
      boundServer.publish(
        'screen-state',
        JSON.stringify({
          type: 'OPERATOR_TOAST',
          toast: toastPayload,
        }),
      );
    },

    /**
     * Publica progresso em tempo real da fila de renderização PPTX/PDF (`PPTX_RENDER_PROGRESS`).
     *
     * @param progress - Snapshot atual de deck/slide e fila pendente.
     */
    publishPptxRenderProgress(progress: unknown) {
      if (!boundServer) return;
      boundServer.publish(
        'screen-state',
        JSON.stringify({
          type: 'PPTX_RENDER_PROGRESS',
          progress,
        }),
      );
    },

    /**
     * Vincula a emissão de novos estados da FSM, StageEngine e DisplayRepository ao pub/sub do Bun.
     *
     * @param serverInstance - Instância ativa do servidor Bun.
     */
    bindFsm(serverInstance: Server<WebSocketData>) {
      boundServer = serverInstance;
      fsm.subscribe((newState: ScreenState) => {
        serverInstance.publish(
          'screen-state',
          JSON.stringify({
            type: 'STATE_CHANGED',
            state: newState,
            stageState: stageEngine?.getState(),
          }),
        );
      });

      if (stageEngine) {
        stageEngine.subscribe((newStageState: LiveStageState) => {
          serverInstance.publish(
            'screen-state',
            JSON.stringify({
              type: 'STAGE_STATE_CHANGED',
              stageState: newStageState,
            }),
          );
        });
      }

      if (displayRepo) {
        displayRepo.subscribe(snapshot => {
          serverInstance.publish(
            'screen-state',
            JSON.stringify({
              type: 'DISPLAY_CONFIG_CHANGED',
              projectorConfig: snapshot.projectorConfig,
              globalTheme: snapshot.globalTheme,
              broadcastSettings: snapshot.broadcastSettings,
            }),
          );
        });
      }

      if (liturgyRepo) {
        liturgyRepo.subscribe((liturgy: LiturgyFile) => {
          serverInstance.publish(
            'screen-state',
            JSON.stringify({
              type: 'LITURGY_UPDATED',
              liturgy,
            }),
          );
        });
      }
    },
  };
}
