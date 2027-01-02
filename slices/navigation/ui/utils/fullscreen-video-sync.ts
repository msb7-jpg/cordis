/**
 * @module slices/navigation/ui/hooks/fullscreen-video-sync
 * @description Sincronização bidirecional autoritativa de vídeo em tela cheia (`mode === 'MEDIA'`) via WebSocket.
 */

import { wsStore, type MediaPlaybackCommand } from '@ui/core/sync/ws-client';

const STATUS_RETRY_INTERVAL_MS = 600;
const STATUS_MAX_RETRIES = 3;
const ABORT_ERROR_NAMES: ReadonlySet<string> = new Set(['AbortError']);
const STATUS_EVENTS = [
  'loadedmetadata',
  'canplay',
  'durationchange',
  'seeked',
  'play',
  'playing',
  'pause',
  'ended',
  'volumechange',
  'error',
  'stalled',
  'waiting',
  'emptied',
] as const;

type CmdHandler = (video: HTMLVideoElement, command: MediaPlaybackCommand, publishStatus: () => void) => void;

const MEDIA_COMMAND_HANDLERS: Record<MediaPlaybackCommand['action'], CmdHandler> = {
  play: (video, _command, publishStatus) => {
    void video.play().then(publishStatus, publishStatus);
  },
  pause: (video, _command, publishStatus) => {
    video.pause();
    publishStatus();
  },
  seek: (video, command, publishStatus) => {
    if (typeof command.time !== 'number' || !Number.isFinite(command.time)) return;
    video.currentTime = Math.max(0, command.time);
    publishStatus();
  },
  setVolume: (video, command, publishStatus) => {
    if (typeof command.volume !== 'number') return;
    video.volume = Math.max(0, Math.min(1, command.volume));
    if (video.volume > 0 && video.muted) video.muted = false;
    publishStatus();
  },
  setMuted: (video, command, publishStatus) => {
    if (typeof command.muted !== 'boolean') return;
    video.muted = command.muted;
    publishStatus();
  },
  setLoop: (video, command, publishStatus) => {
    if (typeof command.loop !== 'boolean') return;
    video.loop = command.loop;
    publishStatus();
  },
  requestStatus: (_video, _command, publishStatus) => publishStatus(),
};

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && ABORT_ERROR_NAMES.has(error.name);
}

function isDocumentVisible(): boolean {
  return typeof document === 'undefined' || document.visibilityState === 'visible';
}

function buildStatusPayload(video: HTMLVideoElement, source: string, senderRole: 'projector' | 'preview') {
  return {
    source,
    isPlaying: !video.paused && !video.ended,
    currentTime: Number.isFinite(video.currentTime) ? video.currentTime : 0,
    duration: Number.isFinite(video.duration) ? video.duration : 0,
    volume: video.volume,
    muted: video.muted,
    loop: video.loop,
    senderRole,
  };
}

function bindVideoEvents(video: HTMLVideoElement, onStatus: () => void): () => void {
  let lastSentAt = 0;
  const handleTimeUpdate = () => {
    const now = Date.now();
    if (now - lastSentAt >= 200) {
      lastSentAt = now;
      onStatus();
    }
  };
  for (const eventName of STATUS_EVENTS) video.addEventListener(eventName, onStatus);
  video.addEventListener('timeupdate', handleTimeUpdate);
  return () => {
    video.removeEventListener('timeupdate', handleTimeUpdate);
    for (const eventName of STATUS_EVENTS) video.removeEventListener(eventName, onStatus);
  };
}

/**
 * Conecta listeners autoritativos de telemetria e comandos WebSocket a um `<video>` em tela cheia no `/projector`.
 *
 * @param video - Elemento HTMLVideoElement em reprodução.
 * @param source - URL/caminho da mídia atual.
 * @param muted - Estado inicial de mudo.
 * @param loop - Estado inicial de repetição.
 * @param overlayPaused - Quando verdadeiro (`blackout`/`showWallpaper`), mantém montado mas pausado.
 * @returns Função de limpeza para desconectar listeners e inscrição WebSocket.
 */
export function attachFullscreenVideoSync(
  video: HTMLVideoElement,
  source: string,
  muted: boolean,
  loop: boolean,
  overlayPaused = false,
): () => void {
  video.muted = muted;
  video.loop = loop;

  const publishStatus = () => {
    if (!isDocumentVisible()) return;
    wsStore.sendMediaPlaybackStatus(buildStatusPayload(video, source, 'projector'));
  };

  const unbindEvents = bindVideoEvents(video, publishStatus);
  if (video.readyState >= 1) publishStatus();

  if (overlayPaused) {
    video.pause();
    publishStatus();
  } else {
    void video.play().then(publishStatus, (error: unknown) => {
      if (isAbortError(error)) return;
      video.muted = true;
      void video.play().then(publishStatus, publishStatus);
    });
  }

  const unsubscribe = wsStore.subscribeMediaCommands(command => {
    if (command.source && command.source !== source) return;
    MEDIA_COMMAND_HANDLERS[command.action](video, command, publishStatus);
  });

  return () => {
    unsubscribe();
    unbindEvents();
  };
}

/**
 * Espelha comandos e telemetria no `<video>` de preview quando um vídeo está em tela cheia,
 * mantendo play/pause/seek/loop responsivos mesmo sem uma janela `/projector` externa conectada.
 *
 * @param video - Elemento HTMLVideoElement do preview do operador.
 * @param source - URL/caminho da mídia atual.
 * @param loop - Estado inicial de repetição.
 * @param overlayPaused - Quando verdadeiro (`blackout`/`showWallpaper`), mantém montado mas pausado.
 * @returns Função de limpeza dos listeners.
 */
export function attachPreviewVideoMirror(
  video: HTMLVideoElement,
  source: string,
  loop: boolean,
  overlayPaused = false,
): () => void {
  video.muted = true;
  video.loop = loop;
  let externalStatusSeen = false;

  const publishFallbackStatus = () => {
    if (externalStatusSeen) return;
    wsStore.sendMediaPlaybackStatus(buildStatusPayload(video, source, 'preview'));
  };

  const unsubscribeStatus = wsStore.subscribeMediaStatus(status => {
    if (status.source !== source || status.senderRole === 'preview') return;
    externalStatusSeen = true;
    video.loop = status.loop;
    if (status.isPlaying && video.paused) void video.play().catch(() => undefined);
    else if (!status.isPlaying && !video.paused) video.pause();
    if (Number.isFinite(status.currentTime) && Math.abs(video.currentTime - status.currentTime) > 0.75) {
      video.currentTime = Math.max(0, status.currentTime);
    }
  });

  const unsubscribeCmd = wsStore.subscribeMediaCommands(command => {
    if (command.source && command.source !== source) return;
    if (externalStatusSeen && command.action !== 'requestStatus') return;
    MEDIA_COMMAND_HANDLERS[command.action](video, command, publishFallbackStatus);
  });

  const unbindEvents = bindVideoEvents(video, publishFallbackStatus);
  if (overlayPaused) {
    video.pause();
    publishFallbackStatus();
  }

  let retries = 0;
  wsStore.sendMediaPlaybackCommand({ action: 'requestStatus', source });
  const retryTimer = setInterval(() => {
    if (externalStatusSeen || retries >= STATUS_MAX_RETRIES) return clearInterval(retryTimer);
    retries += 1;
    wsStore.sendMediaPlaybackCommand({ action: 'requestStatus', source });
  }, STATUS_RETRY_INTERVAL_MS);

  return () => {
    clearInterval(retryTimer);
    unsubscribeStatus();
    unsubscribeCmd();
    unbindEvents();
  };
}
