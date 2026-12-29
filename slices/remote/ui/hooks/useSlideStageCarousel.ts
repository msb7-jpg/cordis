/**
 * @module slices/remote/ui/hooks/useSlideStageCarousel
 * @description Controlador de sincronização e navegação por swipe/scroll horizontal do carrossel de slides remoto.
 */

import { useCallback, useEffect, useRef } from 'react';
import type { ActionCommand } from '@cordis/core';

const SCROLL_SETTLE_DELAY_MS = 120;

/**
 * Opções de configuração do carrossel de palco remoto.
 */
interface UseSlideStageCarouselOptions {
  slideCount: number;
  activeSlideIndex: number;
  dispatch: (command: ActionCommand) => void;
}

/**
 * Retorno do controlador do carrossel horizontal com peek dos slides adjacentes.
 */
interface UseSlideStageCarouselResult {
  carouselRef: React.RefObject<HTMLDivElement | null>;
  handleScroll: () => void;
  scrollToSlide: (slideIndex: number) => void;
}

function findClosestSlideIndex(container: HTMLDivElement): number {
  const children = Array.from(container.children) as HTMLElement[];
  if (children.length === 0) return 0;

  const containerCenter = container.scrollLeft + container.clientWidth / 2;
  let closestIndex = 0;
  let smallestDistance = Number.POSITIVE_INFINITY;

  for (const [index, child] of children.entries()) {
    const childCenter = child.offsetLeft + child.offsetWidth / 2;
    const distance = Math.abs(childCenter - containerCenter);
    if (distance < smallestDistance) {
      smallestDistance = distance;
      closestIndex = index;
    }
  }

  return closestIndex;
}

/**
 * Sincroniza rolagem horizontal com `NAV_GOTO` e centraliza automaticamente o slide ativo.
 *
 * @param options - Total de slides, índice ativo e função de despacho FSM.
 * @returns Referência do container e handlers de scroll e salto direto.
 */
export function useSlideStageCarousel(options: UseSlideStageCarouselOptions): UseSlideStageCarouselResult {
  const { slideCount, activeSlideIndex, dispatch } = options;
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isProgrammaticRef = useRef(false);
  const lastDispatchedRef = useRef(activeSlideIndex);
  const pendingTargetRef = useRef<number | null>(null);
  const programmaticTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const centerSlideElement = useCallback((slideIndex: number, behavior: ScrollBehavior) => {
    const container = carouselRef.current;
    if (!container) return;
    const target = container.children.item(slideIndex) as HTMLElement | null;
    if (!target) return;

    const targetLeft = Math.max(0, target.offsetLeft - (container.clientWidth - target.offsetWidth) / 2);
    isProgrammaticRef.current = true;
    container.scrollTo({ left: targetLeft, behavior });
    if (programmaticTimerRef.current !== null) {
      clearTimeout(programmaticTimerRef.current);
    }
    programmaticTimerRef.current = setTimeout(() => {
      isProgrammaticRef.current = false;
      programmaticTimerRef.current = null;
    }, 450);
  }, []);

  useEffect(() => {
    lastDispatchedRef.current = activeSlideIndex;
    if (slideCount <= 1) return;
    if (pendingTargetRef.current === activeSlideIndex) {
      pendingTargetRef.current = null;
      return;
    }
    pendingTargetRef.current = null;
    centerSlideElement(activeSlideIndex, 'smooth');
  }, [activeSlideIndex, slideCount, centerSlideElement]);

  useEffect(() => {
    return () => {
      if (settleTimerRef.current !== null) {
        clearTimeout(settleTimerRef.current);
      }
      if (programmaticTimerRef.current !== null) {
        clearTimeout(programmaticTimerRef.current);
      }
    };
  }, []);

  const commitScrollPosition = useCallback(() => {
    // Arrastar apenas inspeciona os slides; trocar o slide exige toque explícito (`scrollToSlide`).
    const container = carouselRef.current;
    if (!container || isProgrammaticRef.current || slideCount <= 1) return;
    lastDispatchedRef.current = findClosestSlideIndex(container);
  }, [slideCount]);

  const handleScroll = useCallback(() => {
    if (isProgrammaticRef.current || slideCount <= 1) return;
    if (settleTimerRef.current !== null) {
      clearTimeout(settleTimerRef.current);
    }
    settleTimerRef.current = setTimeout(commitScrollPosition, SCROLL_SETTLE_DELAY_MS);
  }, [commitScrollPosition, slideCount]);

  useEffect(() => {
    const container = carouselRef.current;
    if (!container || slideCount <= 1) return;
    const onScrollEnd = () => commitScrollPosition();
    container.addEventListener('scrollend', onScrollEnd);
    return () => container.removeEventListener('scrollend', onScrollEnd);
  }, [commitScrollPosition, slideCount]);

  const scrollToSlide = useCallback(
    (slideIndex: number) => {
      const clamped = Math.max(0, Math.min(slideIndex, slideCount - 1));
      lastDispatchedRef.current = clamped;
      pendingTargetRef.current = clamped;
      centerSlideElement(clamped, 'smooth');
      if (clamped !== activeSlideIndex) {
        dispatch({ type: 'NAV_GOTO', slideIndex: clamped });
      }
    },
    [activeSlideIndex, slideCount, centerSlideElement, dispatch],
  );

  return { carouselRef, handleScroll, scrollToSlide };
}
