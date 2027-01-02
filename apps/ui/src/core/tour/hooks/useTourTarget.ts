/**
 * @module ui/core/tour/hooks/useTourTarget
 * @description Medição reativa dos alvos, overlays abertos (menu/paleta) e posicionamento com desvio suave.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import type { TourArrowSide, TourCardPosition, TourSpotlightRect } from '@ui/components/ui/motion/tour-overlay';
import type { TourStep } from '../tour-steps';
import {
  measureElementRect,
  resolveCardPlacement,
  type CardDimensions,
  type ViewportSize,
} from '../utils/tour-placement';

interface TourPositionResult {
  targetRect: TourSpotlightRect | null;
  secondaryRect: TourSpotlightRect | null;
  cardPosition: TourCardPosition;
  transformOrigin: string;
  arrowSide: TourArrowSide;
  viewport: ViewportSize;
}

const DEFAULT_CARD_WIDTH = 420;
const DEFAULT_CARD_HEIGHT = 210;
const SEARCH_CENTER_STEP_ID = 'search-center' as const;

/**
 * Observa alvo principal, alvo secundário (preview/menu aberto) e diálogos abertos
 * para empurrar o cartão suavemente sem nunca cobrir a paleta ou menus ativos.
 *
 * @param step - Etapa ativa do tour ou nulo quando fechado.
 * @returns Retângulos de holofote, coordenadas do cartão, origem do morph e lado da seta.
 */
export function useTourTarget(step: TourStep | null): TourPositionResult {
  const targetRectSignal = useSignal<TourSpotlightRect | null>(null);
  const secondaryRectSignal = useSignal<TourSpotlightRect | null>(null);
  const activeDialogRectSignal = useSignal<TourSpotlightRect | null>(null);
  const viewportSignal = useSignal<ViewportSize>({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 720,
  });
  const cardSizeSignal = useSignal<CardDimensions>({
    width: DEFAULT_CARD_WIDTH,
    height: DEFAULT_CARD_HEIGHT,
  });

  useEffect(() => {
    const updateAll = () => {
      const nextViewport = { width: window.innerWidth, height: window.innerHeight };
      viewportSignal.value = nextViewport;

      if (!step) {
        targetRectSignal.value = null;
        secondaryRectSignal.value = null;
        activeDialogRectSignal.value = null;
        return;
      }

      targetRectSignal.value = step.targetSelector ? measureElementRect(step.targetSelector, nextViewport) : null;

      const openMenuRect = step.elevatesHeader ? measureElementRect('[role="menu"]', nextViewport) : null;
      const openDialogRect =
        (step.id as string) === SEARCH_CENTER_STEP_ID
          ? measureElementRect('[role="dialog"]:not([data-testid="tour-dialog"])', nextViewport)
          : null;
      const explicitSecondaryRect = step.secondaryTargetSelector
        ? measureElementRect(step.secondaryTargetSelector, nextViewport)
        : null;

      secondaryRectSignal.value = openMenuRect ?? openDialogRect ?? explicitSecondaryRect;
      activeDialogRectSignal.value = openMenuRect ?? openDialogRect;
    };

    let settleTimer: number | null = null;
    const needsDomObserver = Boolean(
      step && (step.targetSelector || step.elevatesHeader || (step.id as string) === SEARCH_CENTER_STEP_ID),
    );
    const scheduleSettleMeasure = () => {
      requestAnimationFrame(updateAll);
      if (settleTimer !== null) window.clearTimeout(settleTimer);
      // Re-mede após o término das animações de entrada (scale/y) de popovers e modais
      settleTimer = window.setTimeout(updateAll, 210);
    };

    const mutationObserver =
      needsDomObserver && typeof MutationObserver !== 'undefined' ? new MutationObserver(scheduleSettleMeasure) : null;
    if (mutationObserver) mutationObserver.observe(document.body, { childList: true, subtree: true });

    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateAll) : null;
    const targetEl = step?.targetSelector ? document.querySelector(step.targetSelector) : null;
    if (targetEl && resizeObserver) resizeObserver.observe(targetEl);

    const dialogEl = document.querySelector('[data-testid="tour-dialog"]');
    const dialogObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(entries => {
            const entry = entries[0];
            if (!entry) return;
            const width = Math.round(entry.contentRect.width);
            const height = Math.round(entry.contentRect.height);
            if (width > 0 && height > 0) {
              cardSizeSignal.value = { width, height };
            }
          })
        : null;
    if (dialogEl && dialogObserver) dialogObserver.observe(dialogEl);

    updateAll();
    window.addEventListener('resize', updateAll);
    window.addEventListener('scroll', updateAll, true);

    return () => {
      if (settleTimer !== null) window.clearTimeout(settleTimer);
      mutationObserver?.disconnect();
      resizeObserver?.disconnect();
      dialogObserver?.disconnect();
      window.removeEventListener('resize', updateAll);
      window.removeEventListener('scroll', updateAll, true);
    };
  }, [step, targetRectSignal, secondaryRectSignal, activeDialogRectSignal, viewportSignal, cardSizeSignal]);

  const viewport = viewportSignal.value;
  const cardSize = cardSizeSignal.value;
  const fallbackPosition: TourCardPosition = {
    left: Math.round((viewport.width - cardSize.width) / 2),
    top: Math.round((viewport.height - cardSize.height) / 2),
  };

  if (!step) {
    return {
      targetRect: null,
      secondaryRect: null,
      cardPosition: fallbackPosition,
      transformOrigin: 'center center',
      arrowSide: 'none',
      viewport,
    };
  }

  const { position, transformOrigin, arrowSide } = resolveCardPlacement(
    step,
    targetRectSignal.value,
    activeDialogRectSignal.value,
    viewport,
    cardSize,
  );

  return {
    targetRect: targetRectSignal.value,
    secondaryRect: secondaryRectSignal.value,
    cardPosition: position,
    transformOrigin,
    arrowSide,
    viewport,
  };
}
