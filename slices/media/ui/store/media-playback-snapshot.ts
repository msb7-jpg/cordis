/**
 * @module slices/media/ui/store/media-playback-snapshot
 * @description Tipo do snapshot consolidado do player unificado de áudio e vídeo.
 */

import type { MediaPlaybackStatus } from '@ui/core/sync/ws-client';
import type { AudioTrack, EqualizerSettings, LastIntroVideo, RepeatMode } from '../../contracts/media-contracts';

/** Snapshot consolidado de estado do player unificado de áudio e vídeo. */
export interface MediaPlaybackSnapshot {
  audioQueue: AudioTrack[];
  currentTrack: AudioTrack | null;
  isAudioPlaying: boolean;
  audioCurrentTime: number;
  audioDuration: number;
  audioVolume: number;
  equalizer: EqualizerSettings;
  repeatMode: RepeatMode;
  shuffle: boolean;
  lastIntroVideo: LastIntroVideo | null;
  videoStatus: MediaPlaybackStatus | null;
}
