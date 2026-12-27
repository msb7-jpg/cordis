/**
 * @module ui/core/tour/hooks/tour-placement
 * @description Cálculos puros de medição de alvos e posicionamento do cartão do tour.
 */

import type { TourArrowSide, TourCardPosition, TourSpotlightRect } from '@ui/components/ui/motion/tour-overlay';
import type { TourStep } from '../tour-steps';

/**
 * Dimensões atuais da viewport do navegador.
 */
export interface ViewportSize {
  width: number;
  height: number;
}

/**
 * Dimensões reais medidas do cartão do tour.
 */
export interface CardDimensions {
  width: number;
  height: number;
}

/**
 * Posição calculada, origem de transformação e lado da seta indicadora.
 */
export interface PlacementResult {
  position: TourCardPosition;
  transformOrigin: string;
  arrowSide: TourArrowSide;
}

const SPOTLIGHT_PADDING = 6;
const VIEWPORT_MARGIN = 16;
const CARD_GAP = 16;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Mede o retângulo visível de um elemento CSS com padding e recorte seguro na viewport.
 *
 * @param selector - Seletor CSS do elemento alvo.
 * @param viewport - Dimensões atuais da viewport.
 * @returns Retângulo do holofote ou nulo se o elemento não existir ou estiver oculto.
 */
export function measureElementRect(selector: string, viewport: ViewportSize): TourSpotlightRect | null {
  const element = document.querySelector(selector);
  if (!element) return null;
  const bounds = element.getBoundingClientRect();
  if (bounds.width <= 0 || bounds.height <= 0) return null;

  const top = Math.max(4, Math.floor(bounds.top - SPOTLIGHT_PADDING));
  const left = Math.max(4, Math.floor(bounds.left - SPOTLIGHT_PADDING));
  const right = Math.min(viewport.width - 4, Math.ceil(bounds.right + SPOTLIGHT_PADDING));
  const bottom = Math.min(viewport.height - 4, Math.ceil(bounds.bottom + SPOTLIGHT_PADDING));

  return {
    top,
    left,
    width: Math.max(0, right - left),
    height: Math.max(0, bottom - top),
    radius: 12,
  };
}

function resolveVerticalPlacement(
  placement: 'top' | 'bottom',
  rect: TourSpotlightRect,
  viewport: ViewportSize,
  cardSize: CardDimensions,
): PlacementResult {
  const maxLeft = Math.max(VIEWPORT_MARGIN, viewport.width - cardSize.width - VIEWPORT_MARGIN);
  const maxTop = Math.max(VIEWPORT_MARGIN, viewport.height - cardSize.height - VIEWPORT_MARGIN);
  const centerX = rect.left + rect.width / 2;
  const left = clamp(centerX - cardSize.width / 2, VIEWPORT_MARGIN, maxLeft);
  const originX = clamp(centerX - left, 24, cardSize.width - 24);

  if (placement === 'bottom') {
    const belowTop = rect.top + rect.height + CARD_GAP;
    const fitsBelow = belowTop + cardSize.height <= viewport.height - VIEWPORT_MARGIN;
    const top = fitsBelow ? belowTop : clamp(rect.top - cardSize.height - CARD_GAP, VIEWPORT_MARGIN, maxTop);
    return {
      position: { left: Math.round(left), top: Math.round(top) },
      transformOrigin: `${Math.round(originX)}px ${fitsBelow ? 'top' : 'bottom'}`,
      arrowSide: fitsBelow ? 'top' : 'bottom',
    };
  }

  const aboveTop = rect.top - cardSize.height - CARD_GAP;
  const fitsAbove = aboveTop >= VIEWPORT_MARGIN;
  const top = fitsAbove ? aboveTop : clamp(rect.top + rect.height + CARD_GAP, VIEWPORT_MARGIN, maxTop);
  return {
    position: { left: Math.round(left), top: Math.round(top) },
    transformOrigin: `${Math.round(originX)}px ${fitsAbove ? 'bottom' : 'top'}`,
    arrowSide: fitsAbove ? 'bottom' : 'top',
  };
}

function resolveHorizontalPlacement(
  placement: 'left' | 'right',
  rect: TourSpotlightRect,
  viewport: ViewportSize,
  cardSize: CardDimensions,
): PlacementResult {
  const maxLeft = Math.max(VIEWPORT_MARGIN, viewport.width - cardSize.width - VIEWPORT_MARGIN);
  const maxTop = Math.max(VIEWPORT_MARGIN, viewport.height - cardSize.height - VIEWPORT_MARGIN);
  const centerY = rect.top + rect.height / 2;
  const top = clamp(centerY - cardSize.height / 2, VIEWPORT_MARGIN, maxTop);
  const originY = clamp(centerY - top, 24, cardSize.height - 24);

  if (placement === 'right') {
    const rightLeft = rect.left + rect.width + CARD_GAP;
    const fitsRight = rightLeft + cardSize.width <= viewport.width - VIEWPORT_MARGIN;
    const left = fitsRight ? rightLeft : clamp(rect.left - cardSize.width - CARD_GAP, VIEWPORT_MARGIN, maxLeft);
    return {
      position: { left: Math.round(left), top: Math.round(top) },
      transformOrigin: `${fitsRight ? 'left' : 'right'} ${Math.round(originY)}px`,
      arrowSide: fitsRight ? 'left' : 'right',
    };
  }

  const left = clamp(rect.left - cardSize.width - CARD_GAP, VIEWPORT_MARGIN, maxLeft);
  return {
    position: { left: Math.round(left), top: Math.round(top) },
    transformOrigin: `right ${Math.round(originY)}px`,
    arrowSide: 'right',
  };
}

function resolvePushedByOverlay(
  overlayRect: TourSpotlightRect,
  viewport: ViewportSize,
  cardSize: CardDimensions,
): PlacementResult {
  const maxLeft = Math.max(VIEWPORT_MARGIN, viewport.width - cardSize.width - VIEWPORT_MARGIN);
  const maxTop = Math.max(VIEWPORT_MARGIN, viewport.height - cardSize.height - VIEWPORT_MARGIN);
  const fitsRight =
    overlayRect.left + overlayRect.width + CARD_GAP + cardSize.width <= viewport.width - VIEWPORT_MARGIN;
  const fitsLeft = overlayRect.left - CARD_GAP - cardSize.width >= VIEWPORT_MARGIN;

  if (fitsRight) {
    return {
      position: {
        left: Math.round(overlayRect.left + overlayRect.width + CARD_GAP),
        top: Math.round(clamp(overlayRect.top + 16, VIEWPORT_MARGIN, maxTop)),
      },
      transformOrigin: 'left top',
      arrowSide: 'left',
    };
  }

  if (fitsLeft) {
    return {
      position: {
        left: Math.round(overlayRect.left - cardSize.width - CARD_GAP),
        top: Math.round(clamp(overlayRect.top + 16, VIEWPORT_MARGIN, maxTop)),
      },
      transformOrigin: 'right top',
      arrowSide: 'right',
    };
  }

  return {
    position: { left: Math.round(maxLeft), top: Math.round(maxTop) },
    transformOrigin: 'right bottom',
    arrowSide: 'none',
  };
}

/**
 * Calcula a posição ideal do cartão desviando automaticamente de menus ou paletas abertas.
 *
 * @param step - Etapa ativa do tour.
 * @param rect - Retângulo do alvo principal ou nulo.
 * @param overlayRect - Retângulo de menu/diálogo aberto que precisa permanecer livre.
 * @param viewport - Dimensões atuais da viewport.
 * @param cardSize - Dimensões reais medidas do cartão.
 * @returns Posição absoluta, origem de transformação e lado da seta indicadora.
 */
export function resolveCardPlacement(
  step: TourStep,
  rect: TourSpotlightRect | null,
  overlayRect: TourSpotlightRect | null,
  viewport: ViewportSize,
  cardSize: CardDimensions,
): PlacementResult {
  if (overlayRect) {
    return resolvePushedByOverlay(overlayRect, viewport, cardSize);
  }

  const centered: PlacementResult = {
    position: {
      left: Math.round((viewport.width - cardSize.width) / 2),
      top: Math.round((viewport.height - cardSize.height) / 2),
    },
    transformOrigin: 'center center',
    arrowSide: 'none',
  };

  if (!rect || step.placement === 'center' || !step.targetSelector) {
    return centered;
  }

  const placement = step.placement ?? 'bottom';
  if (placement === 'bottom' || placement === 'top') {
    return resolveVerticalPlacement(placement, rect, viewport, cardSize);
  }
  return resolveHorizontalPlacement(placement, rect, viewport, cardSize);
}
