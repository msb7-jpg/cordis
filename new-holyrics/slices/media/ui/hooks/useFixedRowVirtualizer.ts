/**
 * @module slices/media/ui/hooks/useFixedRowVirtualizer
 * @description Virtualizador leve de linhas com altura fixa compatível com React Compiler e Signals.
 */

import { useEffect, type RefObject } from 'react';
import { useSignal } from '@preact/signals-react';

/** Metadados de posicionamento de uma linha virtualizada. */
export interface VirtualRowItem {
  index: number;
  start: number;
}

/** Resultado retornado pelo virtualizador de linhas fixas. */
interface FixedRowVirtualizerResult {
  totalSize: number;
  virtualItems: VirtualRowItem[];
}

/**
 * Calcula a janela visível de linhas de altura fixa dentro de um contêiner rolável.
 *
 * @param rowCount - Quantidade total de linhas.
 * @param rowHeight - Altura fixa estimada por linha em pixels.
 * @param overscan - Número extra de linhas renderizadas acima e abaixo da viewport.
 * @param scrollContainerRef - Referência ao elemento rolável.
 * @returns Altura total do conteúdo e lista de linhas atualmente visíveis.
 */
export function useFixedRowVirtualizer(
  rowCount: number,
  rowHeight: number,
  overscan: number,
  scrollContainerRef: RefObject<HTMLElement | null>,
): FixedRowVirtualizerResult {
  const scrollTop = useSignal(0);
  const viewportHeight = useSignal(600);

  useEffect(() => {
    const element = scrollContainerRef.current;
    if (!element) return;

    const updateMetrics = () => {
      scrollTop.value = element.scrollTop;
      if (element.clientHeight > 0) {
        viewportHeight.value = element.clientHeight;
      }
    };

    updateMetrics();
    element.addEventListener('scroll', updateMetrics, { passive: true });
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateMetrics) : null;
    resizeObserver?.observe(element);

    return () => {
      element.removeEventListener('scroll', updateMetrics);
      resizeObserver?.disconnect();
    };
  }, [scrollContainerRef, scrollTop, viewportHeight]);

  const totalSize = rowCount * rowHeight;
  if (rowCount === 0) {
    return { totalSize: 0, virtualItems: [] };
  }

  const startIndex = Math.max(0, Math.floor(scrollTop.value / rowHeight) - overscan);
  const visibleCount = Math.ceil(viewportHeight.value / rowHeight) + overscan * 2;
  const endIndex = Math.min(rowCount - 1, startIndex + visibleCount);

  const virtualItems: VirtualRowItem[] = [];
  for (let index = startIndex; index <= endIndex; index += 1) {
    virtualItems.push({ index, start: index * rowHeight });
  }

  return { totalSize, virtualItems };
}
