/**
 * Hook reativo para conexão WebSocket da aplicação de Broadcast (OBS Browser Source) com o daemon.
 */

import type { ScreenState } from '@cordis/core';
import { createLogger, INITIAL_SCREEN_STATE } from '@cordis/core';
import { useSignal } from '@preact/signals-react';
import { INITIAL_LIVE_STAGE_STATE, type LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { useEffect, useRef } from 'react';

const logger = createLogger('broadcast-ws');

const HTTPS_PROTOCOL = 'https:' as const;
const VITE_DEV_PORTS = new Set(['3000', '3001', '5173', '5174']);

type BroadcastMessageType = 'SYNC_STATE' | 'STATE_CHANGED' | 'FSM_STATE_UPDATE' | 'STAGE_STATE_CHANGED';

interface BroadcastWsMessage {
  type?: BroadcastMessageType;
  state?: ScreenState;
  stageState?: LiveStageState;
  payload?: ScreenState;
}

/**
 * Resolve a URL WebSocket do overlay de broadcast a partir do host atual.
 *
 * @returns Endereço WebSocket do daemon para clientes de broadcast.
 */
function resolveBroadcastWsUrl(): string {
  if (typeof window !== 'undefined' && window.location?.hostname) {
    const protocol = window.location.protocol === HTTPS_PROTOCOL ? 'wss:' : 'ws:';
    const isViteDevPort = VITE_DEV_PORTS.has(window.location.port);
    const host = isViteDevPort ? `${window.location.hostname}:4040` : window.location.host;
    return `${protocol}//${host}/ws?type=broadcast`;
  }
  return 'ws://localhost:4040/ws?type=broadcast';
}

/**
 * Aplica uma mensagem WebSocket recebida do daemon aos sinais de estado de tela e palco.
 *
 * @param message - Mensagem desserializada recebida pelo WebSocket.
 * @param onState - Atualiza o estado da FSM de projeção.
 * @param onStageState - Atualiza o estado de alertas e palco.
 */
function applyBroadcastMessage(
  message: BroadcastWsMessage,
  onState: (nextState: ScreenState) => void,
  onStageState: (nextStage: LiveStageState) => void,
): void {
  switch (message.type) {
    case 'SYNC_STATE':
    case 'STATE_CHANGED':
      if (message.state) {
        onState(message.state);
      }
      if (message.stageState) {
        onStageState(message.stageState);
      }
      break;
    case 'FSM_STATE_UPDATE':
      if (message.payload) {
        onState(message.payload);
      }
      break;
    case 'STAGE_STATE_CHANGED':
      if (message.stageState) {
        onStageState(message.stageState);
      }
      break;
    default:
      break;
  }
}

/**
 * Hook para conectar a uma fonte de estado da FSM e Stage via WebSocket.
 *
 * @returns Um objeto contendo o estado atualizado da tela, estado de alertas e o status da conexão.
 */
export function useBroadcastConnector() {
  const state = useSignal<ScreenState>(INITIAL_SCREEN_STATE);
  const stageState = useSignal<LiveStageState>(INITIAL_LIVE_STAGE_STATE);
  const isConnected = useSignal(false);
  const websocketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    let isDisposed = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    function connect() {
      if (isDisposed) return;
      websocketRef.current = new WebSocket(resolveBroadcastWsUrl());

      websocketRef.current.onopen = () => {
        isConnected.value = true;
      };

      websocketRef.current.onmessage = event => {
        try {
          const parsed = JSON.parse(String(event.data)) as BroadcastWsMessage;
          applyBroadcastMessage(
            parsed,
            nextState => {
              state.value = nextState;
            },
            nextStage => {
              stageState.value = nextStage;
            },
          );
        } catch (err) {
          logger.warn({ err }, 'Mensagem WebSocket malformada ignorada no broadcast');
        }
      };

      websocketRef.current.onclose = () => {
        isConnected.value = false;
        if (!isDisposed) {
          reconnectTimer = setTimeout(connect, 3000);
        }
      };

      websocketRef.current.onerror = () => {
        websocketRef.current?.close();
      };
    }

    connect();

    return () => {
      isDisposed = true;
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
      }
      websocketRef.current?.close();
    };
  }, [isConnected, stageState, state]);

  return {
    state: state.value,
    stageState: stageState.value,
    isConnected: isConnected.value,
  };
}
