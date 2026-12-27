/**
 * @module slices/navigation/ui/types/live-slide-strip-types
 * @description Tipos e agrupamentos de estado e ações da faixa inferior de slides ao vivo.
 */

import type { OutputControlMask } from '@cordis/core';

/** Estado de navegação e exibição do cabeçalho da faixa de slides ao vivo. */
export interface LiveSlideStripNavState {
  title: string;
  slideIndex: number;
  totalSlides: number;
  isMinimized: boolean;
  canZoomIn: boolean;
  canZoomOut: boolean;
  outputControl: OutputControlMask;
}

/** Ações operacionais disparadas a partir do cabeçalho da faixa de slides. */
export interface LiveSlideStripNavActions {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onPrev: () => void;
  onNext: () => void;
  onClearScreen: () => void;
  onToggleMinimized: () => void;
  onToggleOutputControl: (target: 'blackout' | 'clearText' | 'showWallpaper' | 'freeze') => void;
}
