/**
 * @module slices/bible/ui/hooks/useScrollToSelectedVerse
 * @description Rola suavemente o contêiner rolável para manter o versículo ativo visível sem forced layout thrashing.
 */

import { useEffect, useRef } from 'react';

const SCROLL_VIEWPORT_SELECTOR = '[data-radix-scroll-area-viewport], [data-slot="scroll-area-viewport"]';
const SCROLLABLE_OVERFLOW_VALUES: ReadonlySet<string> = new Set(['auto', 'scroll']);
const COMFORT_MARGIN_PX = 36;
const RAPID_STEP_THRESHOLD_MS = 140;

function findScrollViewport(element: HTMLElement): HTMLElement | null {
  const radixViewport = element.closest<HTMLElement>(SCROLL_VIEWPORT_SELECTOR);
  if (radixViewport) return radixViewport;

  let current = element.parentElement;
  while (current) {
    const style = window.getComputedStyle(current);
    const isScrollableY =
      SCROLLABLE_OVERFLOW_VALUES.has(style.overflowY) && current.scrollHeight > current.clientHeight;
    if (isScrollableY) return current;
    current = current.parentElement;
  }
  return null;
}

/**
 * Garante que o cartão `[data-verse-number]` do versículo alvo esteja visível dentro do viewport,
 * agendando a medição em `requestAnimationFrame` e usando `auto` em passos rápidos para evitar stutter.
 *
 * @param targetVerse - Número do versículo ativo/ao vivo (ou null para não rolar).
 * @param chapterKey - Chave do capítulo carregado (centraliza ao trocar de livro/capítulo/versão).
 * @returns Ref a ser anexada ao contêiner dos versículos.
 */
export function useScrollToSelectedVerse(targetVerse: number | null, chapterKey: string) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastChapterKeyRef = useRef<string>('');
  const lastScrollAtRef = useRef<number>(0);

  useEffect(() => {
    if (targetVerse === null || !chapterKey) return;

    const rafId = window.requestAnimationFrame(() => {
      const target = containerRef.current?.querySelector<HTMLElement>(`[data-verse-number="${targetVerse}"]`);
      if (!target) return;

      const isChapterChange = lastChapterKeyRef.current !== chapterKey;
      lastChapterKeyRef.current = chapterKey;

      const now = performance.now();
      const isRapidStep = !isChapterChange && now - lastScrollAtRef.current < RAPID_STEP_THRESHOLD_MS;
      const scrollBehavior: ScrollBehavior = isRapidStep ? 'auto' : 'smooth';

      const viewport = findScrollViewport(target);
      if (!viewport || typeof viewport.scrollTo !== 'function') {
        if (typeof target.scrollIntoView === 'function') {
          target.scrollIntoView({ block: isChapterChange ? 'center' : 'nearest', behavior: scrollBehavior });
          lastScrollAtRef.current = now;
        }
        return;
      }

      const viewportRect = viewport.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const topOverflow = viewportRect.top + COMFORT_MARGIN_PX - targetRect.top;
      const bottomOverflow = targetRect.bottom - (viewportRect.bottom - COMFORT_MARGIN_PX);

      if (isChapterChange) {
        const targetCenterOffset = targetRect.top - viewportRect.top - (viewportRect.height - targetRect.height) / 2;
        viewport.scrollTo({ top: Math.max(0, viewport.scrollTop + targetCenterOffset), behavior: scrollBehavior });
        lastScrollAtRef.current = now;
        return;
      }

      if (bottomOverflow > 0) {
        viewport.scrollTo({ top: viewport.scrollTop + bottomOverflow, behavior: scrollBehavior });
        lastScrollAtRef.current = now;
      } else if (topOverflow > 0) {
        viewport.scrollTo({ top: Math.max(0, viewport.scrollTop - topOverflow), behavior: scrollBehavior });
        lastScrollAtRef.current = now;
      }
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [targetVerse, chapterKey]);

  return containerRef;
}
