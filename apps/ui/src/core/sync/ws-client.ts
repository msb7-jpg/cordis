/**
 * @module ui/core/sync/ws-client
 * @description Store external agnóstico do React para gerenciamento da conexão WebSocket com o Daemon.
 */

import { INITIAL_SCREEN_STATE, type ActionCommand, type ScreenState } from '@cordis/core';
import type { ActionNotifyPayload } from '@slices/automation/contracts/automation-contracts';
import type { LiturgyFile } from '@slices/liturgy/contracts/liturgy-schema';
import type { PptxRenderProgress } from '@slices/pptx/contracts/pptx-contracts';
import {
  DEFAULT_GLOBAL_THEME,
  DEFAULT_PROJECTOR_CONFIG,
  type GlobalThemeConfig,
  type ProjectorDisplayConfig,
} from '@slices/navigation/contracts/projector-contracts';
import { INITIAL_LIVE_STAGE_STATE, type LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { setOperatorSessionNonce } from '../network/http-client';
import {
  resolveWsUrl,
  type ConnectionListener,
  type GlobalThemeListener,
  type LiturgyUpdatedListener,
  type MediaCommandListener,
  type MediaPlaybackCommand,
  type MediaPlaybackStatus,
  type MediaStatusListener,
  type OperatorToastListener,
  type PptxRenderProgressListener,
  type ProjectorConfigListener,
  type StageStateListener,
  type StateListener,
  type WsServerMessage,
} from './ws-types';

export type { MediaPlaybackCommand, MediaPlaybackStatus };

function createChannel<TValue>() {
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
 * Store external singleton para controle e sincronização de eventos WebSocket.
 */
export class CordisWebSocketStore {
  private socket: WebSocket | null = null;
  private screenState: ScreenState = INITIAL_SCREEN_STATE;
  private stageState: LiveStageState = INITIAL_LIVE_STAGE_STATE;
  private projectorConfig: ProjectorDisplayConfig = DEFAULT_PROJECTOR_CONFIG;
  private globalTheme: GlobalThemeConfig = DEFAULT_GLOBAL_THEME;
  private isConnected = false;
  private retryDelayMs = 1500;
  private readonly maxRetryDelayMs = 10000;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly stateChannel = createChannel<ScreenState>();
  private readonly stageChannel = createChannel<LiveStageState>();
  private readonly projectorConfigChannel = createChannel<ProjectorDisplayConfig>();
  private readonly globalThemeChannel = createChannel<GlobalThemeConfig>();
  private readonly connectionChannel = createChannel<boolean>();
  private readonly mediaCommandChannel = createChannel<MediaPlaybackCommand>();
  private readonly mediaStatusChannel = createChannel<MediaPlaybackStatus>();
  private readonly operatorToastChannel = createChannel<ActionNotifyPayload>();
  private readonly liturgyUpdatedChannel = createChannel<LiturgyFile>();
  private readonly pptxProgressChannel = createChannel<PptxRenderProgress>();

  public subscribePptxRenderProgress = (listener: PptxRenderProgressListener) =>
    this.pptxProgressChannel.subscribe(listener);

  /**
   * Constrói a instância do WebSocket store com a URL do servidor local.
   *
   * @param serverUrl - Endereço WebSocket de conexão.
   */
  constructor(private readonly serverUrl: string = resolveWsUrl('operator')) {}

  /**
   * Inicia o ciclo de vida da conexão WebSocket.
   */
  public connect(): void {
    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
      return;
    }

    try {
      this.socket = new WebSocket(this.serverUrl);

      this.socket.onopen = () => {
        this.isConnected = true;
        this.retryDelayMs = 1500;
        this.connectionChannel.emit(true);
      };

      this.socket.onmessage = (event: MessageEvent) => {
        this.handleIncomingMessage(String(event.data));
      };

      this.socket.onclose = () => {
        this.isConnected = false;
        setOperatorSessionNonce(null);
        this.connectionChannel.emit(false);
        this.socket = null;
        this.scheduleReconnect();
      };

      this.socket.onerror = () => {
        this.socket?.close();
      };
    } catch {
      this.isConnected = false;
      this.connectionChannel.emit(false);
      this.scheduleReconnect();
    }
  }

  /**
   * Despacha um comando tipado de ação litúrgica para o Daemon.
   *
   * @param command - Comando a ser executado na FSM do servidor.
   */
  public dispatch(command: ActionCommand): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ type: 'DISPATCH', command }));
    } else {
      console.warn('[CordisWS] Comando ignorado: WebSocket desconectado.');
    }
  }

  public getSnapshot = (): ScreenState => this.screenState;
  public getStageSnapshot = (): LiveStageState => this.stageState;
  public getProjectorConfigSnapshot = (): ProjectorDisplayConfig => this.projectorConfig;
  public getGlobalThemeSnapshot = (): GlobalThemeConfig => this.globalTheme;
  public getConnectionSnapshot = (): boolean => this.isConnected;

  public subscribeState = (listener: StateListener): (() => void) => this.stateChannel.subscribe(listener);
  public subscribeStageState = (listener: StageStateListener): (() => void) => this.stageChannel.subscribe(listener);
  public subscribeProjectorConfig = (listener: ProjectorConfigListener): (() => void) =>
    this.projectorConfigChannel.subscribe(listener);
  public subscribeGlobalTheme = (listener: GlobalThemeListener): (() => void) =>
    this.globalThemeChannel.subscribe(listener);
  public subscribeConnection = (listener: ConnectionListener): (() => void) =>
    this.connectionChannel.subscribe(listener);
  public subscribeMediaCommands = (listener: MediaCommandListener): (() => void) =>
    this.mediaCommandChannel.subscribe(listener);
  public subscribeMediaStatus = (listener: MediaStatusListener): (() => void) =>
    this.mediaStatusChannel.subscribe(listener);
  public subscribeOperatorToast = (listener: OperatorToastListener): (() => void) =>
    this.operatorToastChannel.subscribe(listener);
  public subscribeLiturgyUpdated = (listener: LiturgyUpdatedListener): (() => void) =>
    this.liturgyUpdatedChannel.subscribe(listener);

  public sendMediaPlaybackCommand = (command: MediaPlaybackCommand): void => {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ type: 'MEDIA_PLAYBACK_COMMAND', command }));
    }
  };

  public sendMediaPlaybackStatus = (status: MediaPlaybackStatus): void => {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ type: 'MEDIA_PLAYBACK_STATUS', status }));
    }
  };

  private handleIncomingMessage(rawData: string): void {
    try {
      const payload = JSON.parse(rawData) as WsServerMessage;
      this.routeServerMessage(payload);
    } catch {
      // Ignora mensagens malformadas
    }
  }

  private routeServerMessage(payload: WsServerMessage): void {
    if (payload.type === 'SYNC_STATE' || payload.type === 'STATE_CHANGED') {
      this.applySyncPayload(payload);
    } else if (payload.type === 'STAGE_STATE_CHANGED' && payload.stageState) {
      this.stageState = payload.stageState;
      this.stageChannel.emit(this.stageState);
    } else if (payload.type === 'DISPLAY_CONFIG_CHANGED') {
      this.applyDisplayConfig(payload.projectorConfig, payload.globalTheme);
    } else if (payload.type === 'MEDIA_PLAYBACK_COMMAND' && payload.command) {
      this.mediaCommandChannel.emit(payload.command);
    } else if (payload.type === 'MEDIA_PLAYBACK_STATUS' && payload.status) {
      this.mediaStatusChannel.emit(payload.status);
    } else if (payload.type === 'OPERATOR_TOAST' && payload.toast) {
      this.operatorToastChannel.emit(payload.toast);
    } else if (payload.type === 'LITURGY_UPDATED' && payload.liturgy) {
      this.liturgyUpdatedChannel.emit(payload.liturgy);
    } else if (payload.type === 'PPTX_RENDER_PROGRESS' && payload.progress) {
      this.pptxProgressChannel.emit(payload.progress);
    }
  }

  private applySyncPayload(payload: Extract<WsServerMessage, { type: 'SYNC_STATE' | 'STATE_CHANGED' }>): void {
    if (payload.type === 'SYNC_STATE' && payload.operatorSessionNonce) {
      setOperatorSessionNonce(payload.operatorSessionNonce);
    }
    if (payload.state) {
      this.screenState = payload.state;
      this.stateChannel.emit(this.screenState);
    }
    if (payload.stageState) {
      this.stageState = payload.stageState;
      this.stageChannel.emit(this.stageState);
    }
    this.applyDisplayConfig(payload.projectorConfig, payload.globalTheme);
  }

  private applyDisplayConfig(projectorConfig?: ProjectorDisplayConfig, globalTheme?: GlobalThemeConfig): void {
    if (projectorConfig) {
      this.projectorConfig = projectorConfig;
      this.projectorConfigChannel.emit(this.projectorConfig);
    }
    if (globalTheme) {
      this.globalTheme = globalTheme;
      this.globalThemeChannel.emit(this.globalTheme);
    }
  }

  private scheduleReconnect(): void {
    if (this.retryTimer) return;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      this.retryDelayMs = Math.min(this.retryDelayMs * 1.5, this.maxRetryDelayMs);
      this.connect();
    }, this.retryDelayMs);
  }
}

export const wsStore = new CordisWebSocketStore();
