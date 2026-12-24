/**
 * @module slices/media/ui/types/player-transport-types
 * @description Tipos agrupados de estado e ações para controles de transporte de mídia.
 */

import type { RepeatMode } from '../../contracts/media-contracts';

/** Estado agrupado dos controles de transporte do player. */
export interface PlayerTransportState {
  isPlaying: boolean;
  isVideoMode: boolean;
  hasTrack: boolean;
  hasQueue: boolean;
  videoLoop: boolean;
  repeatMode: RepeatMode;
  shuffle: boolean;
  volume: number;
  isMuted: boolean;
}

/** Ações dos controles de transporte do player. */
export interface PlayerTransportActions {
  onToggleVideoLoop: () => void;
  onCycleRepeat: () => void;
  onToggleShuffle: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onTogglePlay: () => void;
  onStop: () => void;
  onToggleMute: () => void;
  onVolumeChange: (level: number) => void;
}
