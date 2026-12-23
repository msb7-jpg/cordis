/**
 * @module slices/media/ui/components/unified-player-helpers
 * @description Helpers de derivação de visualização e despacho de transporte do `UnifiedMediaPlayerPanel`.
 */

import type { ScreenState } from '@cordis/core';
import { deriveUnifiedPlayerViewModel } from '../store/media-playback-helpers';
import { mediaPlaybackStore } from '../store/media-playback-store';

const NEXT_REPEAT_MODE = { all: 'one', one: 'off', off: 'all' } as const;

interface VolumeRef {
  value: number;
}

function toggleAudioMuteState(audioVolume: number, previousAudioVolume: VolumeRef): void {
  if (audioVolume > 0) {
    previousAudioVolume.value = audioVolume;
    mediaPlaybackStore.setAudioVolume(0);
    return;
  }
  mediaPlaybackStore.setAudioVolume(previousAudioVolume.value || 0.8);
}

function buildActiveMediaKey(state: ScreenState, trackId: string | undefined): string {
  const videoPart = state.mode === 'MEDIA' && state.background.type === 'video' ? (state.background.source ?? '') : '';
  return `${videoPart}|${trackId ?? ''}`;
}

/**
 * Resolve o view model ativo, chave de reset automático e estado de seek do player unificado.
 *
 * @param state - Estado atual da projeção.
 * @param snapshot - Snapshot da store de reprodução.
 * @param override - Preferência manual vinculada à mídia ativa.
 * @returns View model, chave de mídia, chave do slider e flag de seek desabilitado.
 */
export function resolvePlayerView(
  state: ScreenState,
  snapshot: ReturnType<typeof mediaPlaybackStore.getSnapshot>,
  override: { key: string; view: 'AUDIO' | 'VIDEO' } | null,
) {
  const activeMediaKey = buildActiveMediaKey(state, snapshot.currentTrack?.id);
  const effectiveManualView = override?.key === activeMediaKey ? override.view : 'AUTO';
  const view = deriveUnifiedPlayerViewModel(state, snapshot, effectiveManualView);
  const sliderKey = `${view.isVideoMode ? 'video' : 'audio'}:${view.sourceUrl ?? 'none'}`;
  const isSeekDisabled = (!view.isVideoMode && !snapshot.currentTrack) || view.duration <= 0;
  return { view, activeMediaKey, sliderKey, isSeekDisabled };
}

/**
 * Constrói os manipuladores de transporte compartilhados entre modo Vídeo e Áudio.
 *
 * @param view - Modelo de visualização ativo.
 * @param videoSource - URL do vídeo em projeção.
 * @param audioVolume - Volume atual do áudio.
 * @param repeatMode - Modo de repetição da fila de áudio.
 * @param previousAudioVolume - Sinal com o último volume antes do mudo.
 * @returns Conjunto de callbacks de transporte do player.
 */
export function createTransportHandlers(
  view: ReturnType<typeof deriveUnifiedPlayerViewModel>,
  videoSource: string,
  audioVolume: number,
  repeatMode: 'all' | 'one' | 'off',
  previousAudioVolume: VolumeRef,
) {
  const { isVideoMode, isPlaying, isMuted, videoLoop } = view;
  return {
    onSeek: (seconds: number) =>
      isVideoMode
        ? mediaPlaybackStore.sendVideoCommand('seek', { source: videoSource, time: seconds })
        : mediaPlaybackStore.seekAudioTo(seconds),
    onToggleVideoLoop: () => mediaPlaybackStore.sendVideoCommand('setLoop', { source: videoSource, loop: !videoLoop }),
    onCycleRepeat: () => mediaPlaybackStore.setRepeatMode(NEXT_REPEAT_MODE[repeatMode]),
    onTogglePlay: () =>
      isVideoMode
        ? mediaPlaybackStore.sendVideoCommand(isPlaying ? 'pause' : 'play', { source: videoSource })
        : void mediaPlaybackStore.toggleAudioPlay(),
    onStop: () => {
      if (!isVideoMode) return mediaPlaybackStore.stopAudio();
      mediaPlaybackStore.sendVideoCommand('pause', { source: videoSource });
      mediaPlaybackStore.sendVideoCommand('seek', { source: videoSource, time: 0 });
    },
    onToggleMute: () =>
      isVideoMode
        ? mediaPlaybackStore.sendVideoCommand('setMuted', { source: videoSource, muted: !isMuted })
        : toggleAudioMuteState(audioVolume, previousAudioVolume),
    onVolumeChange: (nextLevel: number) =>
      isVideoMode
        ? mediaPlaybackStore.sendVideoCommand('setVolume', { source: videoSource, volume: nextLevel })
        : mediaPlaybackStore.setAudioVolume(nextLevel),
  };
}
