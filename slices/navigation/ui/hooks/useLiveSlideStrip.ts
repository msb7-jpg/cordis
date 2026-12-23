/**
 * @module slices/navigation/ui/hooks/useLiveSlideStrip
 * @description Hook controlador da faixa inferior de slides ao vivo (zoom, minimização persistida, scroll horizontal e auto-scroll).
 */

import { useEffect, useRef } from 'react';
import { useSignal } from '@preact/signals-react';
import type { ScreenState } from '@cordis/core';
import {
  clampLiveStripZoomIndex,
  DEFAULT_LIVE_STRIP_ZOOM_INDEX,
  LIVE_STRIP_ZOOM_WIDTHS,
} from './live-slide-strip-helpers';

const MINIMIZED_STORAGE_KEY = 'cordis-live-strip-minimized';
const ZOOM_STORAGE_KEY = 'cordis-live-strip-zoom';
const BOOLEAN_STORAGE_VALUES: Record<string, boolean> = {
  true: true,
  false: false,
};

function readStoredMinimized(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(MINIMIZED_STORAGE_KEY);
    return raw ? Boolean(BOOLEAN_STORAGE_VALUES[raw]) : false;
  } catch {
    return false;
  }
}

function readStoredZoomIndex(): number {
  if (typeof window === 'undefined') return DEFAULT_LIVE_STRIP_ZOOM_INDEX;
  try {
    const raw = window.localStorage.getItem(ZOOM_STORAGE_KEY);
    if (raw === null) return DEFAULT_LIVE_STRIP_ZOOM_INDEX;
    const parsed = Number.parseInt(raw, 10);
    return Number.isNaN(parsed) ? DEFAULT_LIVE_STRIP_ZOOM_INDEX : clampLiveStripZoomIndex(parsed);
  } catch {
    return DEFAULT_LIVE_STRIP_ZOOM_INDEX;
  }
}

function persistStorageValue(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignora falha de quota em navegadores restritos
  }
}

/**
 * Gerencia zoom, minimização persistida, conversão de scroll e auto-scroll do slide ao vivo.
 *
 * @param state - Estado atual da projeção na FSM.
 * @returns Estado reativo, ref do contêiner horizontal e manipuladores de UI.
 */
export function useLiveSlideStrip(state: ScreenState) {
  const isMinimized = useSignal<boolean>(readStoredMinimized());
  const zoomIndex = useSignal<number>(readStoredZoomIndex());
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const activeSlideIndex = state.foreground.slideIndex;
  const activeItemId = state.activeItemId;
  const activeMode = state.mode;
  const minimizedValue = isMinimized.value;

  useEffect(() => {
    if (activeMode === 'EMPTY' || minimizedValue) return;
    const container = scrollContainerRef.current;
    if (!container) return;
    const activeCard = container.querySelector<HTMLElement>(`[data-live-slide-index="${activeSlideIndex}"]`);
    activeCard?.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
  }, [activeMode, activeItemId, activeSlideIndex, minimizedValue]);

  const setZoomIndex = (nextIndex: number) => {
    const clamped = clampLiveStripZoomIndex(nextIndex);
    zoomIndex.value = clamped;
    persistStorageValue(ZOOM_STORAGE_KEY, String(clamped));
  };

  const toggleMinimized = () => {
    const next = !isMinimized.value;
    isMinimized.value = next;
    persistStorageValue(MINIMIZED_STORAGE_KEY, String(next));
  };

  const handleHorizontalWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    const container = scrollContainerRef.current;
    if (!container || event.deltaY === 0 || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    container.scrollLeft += event.deltaY;
  };

  const currentZoomIndex = zoomIndex.value;
  const cardWidthPx = LIVE_STRIP_ZOOM_WIDTHS[currentZoomIndex] ?? LIVE_STRIP_ZOOM_WIDTHS[DEFAULT_LIVE_STRIP_ZOOM_INDEX];

  return {
    isMinimized: minimizedValue,
    cardWidthPx,
    canZoomIn: currentZoomIndex < LIVE_STRIP_ZOOM_WIDTHS.length - 1,
    canZoomOut: currentZoomIndex > 0,
    zoomIn: () => setZoomIndex(currentZoomIndex + 1),
    zoomOut: () => setZoomIndex(currentZoomIndex - 1),
    toggleMinimized,
    scrollContainerRef,
    handleHorizontalWheel,
  };
}
