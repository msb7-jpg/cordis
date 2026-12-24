/**
 * @module slices/navigation/ui/hooks/fullscreen-video-sync
 * @description Sincronização bidirecional de reprodução de vídeo em tela cheia (`mode === 'MEDIA'`) via WebSocket.
 */

import { wsStore, type MediaPlaybackCommand } from '@ui/core/sync/ws-client';

function applySeekCommand(video: HTMLVideoElement, command: MediaPlaybackCommand, publishStatus: () => void): void {
  if (typeof command.time !== 'number' || !Number.isFinite(command.time)) return;
  video.currentTime = Math.max(0, command.time);
  publishStatus();
}

function applyVolumeCommand(video: HTMLVideoElement, command: MediaPlaybackCommand, publishStatus: () => void): void {
  if (typeof command.volume !== 'number') return;
  video.volume = Math.max(0, Math.min(1, command.volume));
  if (video.volume > 0 && video.muted) {
    video.muted = false;
  }
  publishStatus();
}

function applyMutedCommand(video: HTMLVideoElement, command: MediaPlaybackCommand, publishStatus: () => void): void {
  if (typeof command.muted !== 'boolean') return;
  video.muted = command.muted;
  publishStatus();
}

function applyLoopCommand(video: HTMLVideoElement, command: MediaPlaybackCommand, publishStatus: () => void): void {
  if (typeof command.loop !== 'boolean') return;
  video.loop = command.loop;
  publishStatus();
}

const MEDIA_COMMAND_HANDLERS: Record<
  MediaPlaybackCommand['action'],
  (video: HTMLVideoElement, command: MediaPlaybackCommand, publishStatus: () => void) => void
> = {
  play: video => {
    video.play().catch(() => {});
  },
  pause: video => {
    video.pause();
  },
  seek: applySeekCommand,
  setVolume: applyVolumeCommand,
  setMuted: applyMutedCommand,
  setLoop: applyLoopCommand,
};

function applyMediaCommand(video: HTMLVideoElement, command: MediaPlaybackCommand, publishStatus: () => void): void {
  const handler = MEDIA_COMMAND_HANDLERS[command.action];
  handler(video, command, publishStatus);
}

/**
 * Conecta listeners de telemetria e comandos WebSocket a um elemento `<video>` em tela cheia.
 *
 * @param video - Elemento HTMLVideoElement em reprodução.
 * @param source - URL/caminho da mídia atual.
 * @param muted - Estado inicial de mudo.
 * @param loop - Estado inicial de repetição.
 * @returns Função de limpeza para desconectar listeners e inscrição WebSocket.
 */
export function attachFullscreenVideoSync(
  video: HTMLVideoElement,
  source: string,
  muted: boolean,
  loop: boolean,
): () => void {
  video.muted = muted;
  video.loop = loop;

  const publishStatus = () => {
    wsStore.sendMediaPlaybackStatus({
      source,
      isPlaying: !video.paused && !video.ended,
      currentTime: Number.isFinite(video.currentTime) ? video.currentTime : 0,
      duration: Number.isFinite(video.duration) ? video.duration : 0,
      volume: video.volume,
      muted: video.muted,
      loop: video.loop,
    });
  };

  let lastSentAt = 0;
  const handleTimeUpdate = () => {
    const now = Date.now();
    if (now - lastSentAt >= 200) {
      lastSentAt = now;
      publishStatus();
    }
  };

  video.addEventListener('timeupdate', handleTimeUpdate);
  video.addEventListener('loadedmetadata', publishStatus);
  video.addEventListener('durationchange', publishStatus);
  video.addEventListener('seeked', publishStatus);
  video.addEventListener('play', publishStatus);
  video.addEventListener('pause', publishStatus);
  video.addEventListener('ended', publishStatus);
  video.addEventListener('volumechange', publishStatus);

  if (video.readyState >= 1) {
    publishStatus();
  }

  video.play().catch(() => {
    video.muted = true;
    video.play().catch(() => {});
    publishStatus();
  });

  const unsubscribe = wsStore.subscribeMediaCommands((command: MediaPlaybackCommand) => {
    if (command.source && command.source !== source) return;
    applyMediaCommand(video, command, publishStatus);
  });

  return () => {
    unsubscribe();
    video.removeEventListener('timeupdate', handleTimeUpdate);
    video.removeEventListener('loadedmetadata', publishStatus);
    video.removeEventListener('durationchange', publishStatus);
    video.removeEventListener('seeked', publishStatus);
    video.removeEventListener('play', publishStatus);
    video.removeEventListener('pause', publishStatus);
    video.removeEventListener('ended', publishStatus);
    video.removeEventListener('volumechange', publishStatus);
  };
}
