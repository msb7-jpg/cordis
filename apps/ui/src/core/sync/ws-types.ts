/**
 * @module ui/core/sync/ws-types
 * @description Tipos de assinatura, payloads de telemetria de mídia e resolução de URL WebSocket.
 */

import type { ScreenState } from '@cordis/core';
import type { ActionNotifyPayload } from '@slices/automation/contracts/automation-contracts';
import type { LiturgyFile } from '@slices/liturgy/contracts/liturgy-schema';
import type { PptxRenderProgress } from '@slices/pptx/contracts/pptx-contracts';
import type { GlobalThemeConfig, ProjectorDisplayConfig } from '@slices/navigation/contracts/projector-contracts';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';

/**
 * Callback notificado em mudanças de conectividade do WebSocket.
 */
export type ConnectionListener = (connected: boolean) => void;

/**
 * Callback notificado em atualizações do estado principal da projeção.
 */
export type StateListener = (state: ScreenState) => void;

/**
 * Callback notificado em atualizações do estado de palco (alertas e cronômetro).
 */
export type StageStateListener = (stageState: LiveStageState) => void;

/**
 * Callback notificado em atualizações de calibração/configuração do projetor.
 */
export type ProjectorConfigListener = (config: ProjectorDisplayConfig) => void;

/**
 * Callback notificado em atualizações do Tema Global de projeção.
 */
export type GlobalThemeListener = (theme: GlobalThemeConfig) => void;

/**
 * Comando remoto de controle de reprodução de mídia enviado ao projetor.
 */
export interface MediaPlaybackCommand {
  action: 'play' | 'pause' | 'seek' | 'setVolume' | 'setMuted' | 'setLoop' | 'requestStatus';
  source?: string;
  time?: number;
  volume?: number;
  muted?: boolean;
  loop?: boolean;
}

/**
 * Telemetria atual da reprodução de vídeo reportada pelo projetor.
 */
export interface MediaPlaybackStatus {
  source: string;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  loop: boolean;
  senderRole?: 'projector' | 'preview';
}

/**
 * Callback notificado ao receber comando remoto de mídia no projetor.
 */
export type MediaCommandListener = (command: MediaPlaybackCommand) => void;

/**
 * Callback notificado ao receber telemetria de mídia do projetor.
 */
export type MediaStatusListener = (status: MediaPlaybackStatus) => void;

/**
 * Callback notificado ao receber uma notificação toast emitida pelo daemon.
 */
export type OperatorToastListener = (payload: ActionNotifyPayload) => void;

/**
 * Callback notificado quando o roteiro litúrgico (`culto.json`) é alterado no daemon.
 */
export type LiturgyUpdatedListener = (liturgy: LiturgyFile) => void;

/**
 * Callback notificado quando o progresso da fila de renderização PPTX/PDF é atualizado no daemon.
 */
export type PptxRenderProgressListener = (progress: PptxRenderProgress) => void;

/**
 * Cria um canal pub/sub mínimo para distribuição de eventos do WebSocket store.
 *
 * @returns Objeto com métodos `subscribe` e `emit`.
 */
export function createWsChannel<TValue>() {
  const listeners = new Set<(value: TValue) => void>();
  return {
    subscribe: (listener: (value: TValue) => void): (() => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    emit: (value: TValue): void => {
      for (const listener of listeners) {
        listener(value);
      }
    },
  };
}

/**
 * Envelope de mensagem recebida do servidor WebSocket do daemon.
 */
export type WsServerMessage =
  | {
      type: 'SYNC_STATE' | 'STATE_CHANGED';
      state?: ScreenState;
      stageState?: LiveStageState;
      projectorConfig?: ProjectorDisplayConfig;
      globalTheme?: GlobalThemeConfig;
      operatorSessionNonce?: string;
    }
  | {
      type: 'STAGE_STATE_CHANGED';
      stageState?: LiveStageState;
    }
  | {
      type: 'DISPLAY_CONFIG_CHANGED';
      projectorConfig?: ProjectorDisplayConfig;
      globalTheme?: GlobalThemeConfig;
    }
  | {
      type: 'MEDIA_PLAYBACK_COMMAND';
      command?: MediaPlaybackCommand;
    }
  | {
      type: 'MEDIA_PLAYBACK_STATUS';
      status?: MediaPlaybackStatus;
    }
  | {
      type: 'OPERATOR_TOAST';
      toast?: ActionNotifyPayload;
    }
  | {
      type: 'LITURGY_UPDATED';
      liturgy?: LiturgyFile;
    }
  | {
      type: 'PPTX_RENDER_PROGRESS';
      progress?: PptxRenderProgress;
    };

const HTTPS_PROTOCOL = 'https:' as const;
const TAURI_PROTOCOL = 'tauri:' as const;
const TAURI_HOSTNAME = 'tauri.localhost' as const;
const VITE_DEV_PORTS: ReadonlySet<string> = new Set(['3000', '3001', '5173']);

/**
 * Resolve a URL WebSocket dinamicamente com base no host atual para suportar clientes LAN e Tauri.
 *
 * @param clientType - Tipo do cliente conectado ao daemon.
 * @returns Endereço WebSocket completo.
 */
export function resolveWsUrl(clientType: 'operator' | 'broadcast' = 'operator'): string {
  if (typeof window !== 'undefined' && window.location?.hostname) {
    if (window.location.protocol === TAURI_PROTOCOL || window.location.hostname === TAURI_HOSTNAME) {
      return `ws://127.0.0.1:4040/ws?type=${clientType}`;
    }
    const protocol = window.location.protocol === HTTPS_PROTOCOL ? 'wss:' : 'ws:';
    const daemonPort = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_DAEMON_PORT || '4040';
    const host = VITE_DEV_PORTS.has(window.location.port)
      ? `${window.location.hostname}:${daemonPort}`
      : window.location.host;
    return `${protocol}//${host}/ws?type=${clientType}`;
  }
  return `ws://localhost:4040/ws?type=${clientType}`;
}
