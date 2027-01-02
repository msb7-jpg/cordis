/**
 * @module ui/core/hooks/useFixedRowVirtualizer
 * @description Virtualizador leve e reutilizável de linhas com altura fixa, throttle via `requestAnimationFrame` e dedupe de janela visível.
 */

import { useEffect, type RefObject } from 'react';
import { useSignal } from '@preact/signals-react';

/** Metadados de posicionamento de uma linha virtualizada. */
export interface VirtualRowItem {
  index: number;
  start: number;
}

/** Janela de índices visíveis atualmente calculada. */
interface VisibleWindow {
  startIndex: number;
  endIndex: number;
}

/** Resultado retornado pelo virtualizador de linhas fixas. */
interface FixedRowVirtualizerResult {
  totalSize: number;
  virtualItems: VirtualRowItem[];
}

function computeVisibleWindow(
  rowCount: number,
  rowHeight: number,
  overscan: number,
  scrollTop: number,
  viewportHeight: number,
): VisibleWindow {
  if (rowCount <= 0 || rowHeight <= 0) {
    return { startIndex: 0, endIndex: -1 };
  }
  const startIndex = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  const visibleCount = Math.ceil(viewportHeight / rowHeight) + overscan * 2;
  const endIndex = Math.min(rowCount - 1, startIndex + visibleCount);
  return { startIndex, endIndex };
}

/**
 * Calcula somente a janela visível de linhas de altura fixa dentro de um contêiner rolável.
 * Atualiza o estado reativo apenas quando os limites da janela mudam (não a cada pixel rolado).
 *
 * @param rowCount - Quantidade total de linhas.
 * @param rowHeight - Altura fixa estimada por linha em pixels.
 * @param overscan - Número extra de linhas renderizadas acima e abaixo da viewport (padrão: `3`).
 * @param scrollContainerRef - Referência ao elemento rolável.
 * @returns Altura total do conteúdo e lista de linhas atualmente visíveis.
 */
export function useFixedRowVirtualizer(
  rowCount: number,
  rowHeight: number,
  overscan = 3,
  scrollContainerRef: RefObject<HTMLElement | null>,
): FixedRowVirtualizerResult {
  const windowSignal = useSignal<VisibleWindow>(computeVisibleWindow(rowCount, rowHeight, overscan, 0, 600));

  useEffect(() => {
    const element = scrollContainerRef.current;
    if (!element) {
      const fallback = computeVisibleWindow(rowCount, rowHeight, overscan, 0, 600);
      if (fallback.startIndex !== windowSignal.value.startIndex || fallback.endIndex !== windowSignal.value.endIndex) {
        windowSignal.value = fallback;
      }
      return;
    }

    let rafId: number | null = null;
    const syncWindow = () => {
      rafId = null;
      const viewportHeight = element.clientHeight > 0 ? element.clientHeight : 600;
      const next = computeVisibleWindow(rowCount, rowHeight, overscan, element.scrollTop, viewportHeight);
      const current = windowSignal.value;
      if (next.startIndex !== current.startIndex || next.endIndex !== current.endIndex) {
        windowSignal.value = next;
      }
    };

    const scheduleSync = () => {
      if (rafId !== null) return;
      rafId = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(syncWindow) : null;
      if (rafId === null) syncWindow();
    };

    syncWindow();
    element.addEventListener('scroll', scheduleSync, { passive: true });
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleSync) : null;
    resizeObserver?.observe(element);

    return () => {
      if (rafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
      }
      element.removeEventListener('scroll', scheduleSync);
      resizeObserver?.disconnect();
    };
  }, [rowCount, rowHeight, overscan, scrollContainerRef, windowSignal]);

  const totalSize = rowCount * rowHeight;
  if (rowCount <= 0) {
    return { totalSize: 0, virtualItems: [] };
  }

  const clampedStart = Math.max(0, Math.min(windowSignal.value.startIndex, rowCount - 1));
  const clampedEnd = Math.min(rowCount - 1, windowSignal.value.endIndex);
  const virtualItems: VirtualRowItem[] = [];
  for (let index = clampedStart; index <= clampedEnd; index += 1) {
    virtualItems.push({ index, start: index * rowHeight });
  }

  return { totalSize, virtualItems };
}
