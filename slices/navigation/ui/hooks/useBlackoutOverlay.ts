/**
 * @module slices/navigation/ui/hooks/useBlackoutOverlay
 * @description Hook de animação radial borders-to-center para o modo Blackout do projetor.
 */

import { useEffect, useRef, type RefObject } from 'react';
import { useSignal } from '@preact/signals-react';

const BLACKOUT_CLOSE_SPEED = 1.55;
const BLACKOUT_OPEN_SPEED = 1.75;
const MIN_PROGRESS_EPSILON = 0.002;

interface BlackoutOverlayState {
  overlayRef: RefObject<HTMLDivElement | null>;
  isFullyBlackedOut: boolean;
}

function applyBlackoutFrame(element: HTMLDivElement | null, rawProgress: number): void {
  if (!element) return;

  if (rawProgress <= 0.001) {
    element.style.opacity = '0';
    element.style.background = 'transparent';
    return;
  }

  if (rawProgress >= 0.999) {
    element.style.opacity = '1';
    element.style.background = 'rgba(0, 0, 0, 1)';
    return;
  }

  const eased =
    rawProgress < 0.5 ? 4 * rawProgress * rawProgress * rawProgress : 1 - Math.pow(-2 * rawProgress + 2, 3) / 2;

  const outerStop = Math.max(0, (1 - eased) * 142);
  const feather = 34 * (1 - eased * 0.7);
  const innerStop = Math.max(0, outerStop - feather);
  const midStop = (innerStop + outerStop) / 2;
  const centerDim = Math.pow(eased, 3);

  element.style.opacity = String(Math.min(1, eased * 3.2));
  element.style.background = `radial-gradient(ellipse at 50% 50%, rgba(0, 0, 0, ${centerDim.toFixed(3)}) ${innerStop.toFixed(2)}%, rgba(0, 0, 0, ${Math.min(1, 0.82 + centerDim * 0.18).toFixed(3)}) ${midStop.toFixed(2)}%, rgba(0, 0, 0, 1) ${outerStop.toFixed(2)}%)`;
}

/**
 * Anima o blackout das bordas para o centro ao ativar e do centro para as bordas ao desativar.
 *
 * @param isBlackout - Estado atual do controle de saída blackout.
 * @returns Referência do elemento overlay e flag indicando se o fechamento total já concluiu.
 */
export function useBlackoutOverlay(isBlackout: boolean): BlackoutOverlayState {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<number | null>(null);
  const progressRef = useRef(isBlackout ? 1 : 0);
  const isFullyBlackedOut = useSignal(isBlackout);

  useEffect(() => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reducedMotion || typeof window.requestAnimationFrame !== 'function') {
      progressRef.current = isBlackout ? 1 : 0;
      applyBlackoutFrame(overlayRef.current, progressRef.current);
      isFullyBlackedOut.value = isBlackout;
      return;
    }

    if (!isBlackout) {
      isFullyBlackedOut.value = false;
    }

    let lastTime = performance.now();
    const tick = (now: number) => {
      const deltaSec = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const target = isBlackout ? 1 : 0;
      const speed = isBlackout ? BLACKOUT_CLOSE_SPEED : BLACKOUT_OPEN_SPEED;

      if (Math.abs(progressRef.current - target) > MIN_PROGRESS_EPSILON) {
        progressRef.current =
          progressRef.current < target
            ? Math.min(1, progressRef.current + deltaSec * speed)
            : Math.max(0, progressRef.current - deltaSec * speed);
        applyBlackoutFrame(overlayRef.current, progressRef.current);
        frameRef.current = window.requestAnimationFrame(tick);
      } else {
        progressRef.current = target;
        applyBlackoutFrame(overlayRef.current, progressRef.current);
        isFullyBlackedOut.value = isBlackout;
      }
    };

    applyBlackoutFrame(overlayRef.current, progressRef.current);
    frameRef.current = window.requestAnimationFrame(tick);

    return () => {
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
    };
  }, [isBlackout, isFullyBlackedOut]);

  return {
    overlayRef,
    isFullyBlackedOut: isFullyBlackedOut.value,
  };
}
