/**
 * @module slices/remote/ui/hooks/useSlideHoldPreview
 * @description Gerencia gesto de pressionar-e-segurar (press-and-hold) nos slides do controle remoto móvel
 * para maximizar o slide via `<Lightbox>` enquanto o usuário segura.
 */

import { useEffect, useRef } from 'react';
import { useSignal } from '@preact/signals-react';
import type { SlideItem } from '@cordis/core';

const HOLD_DELAY_MS = 180;
const MOVE_CANCEL_PX = 10;

/** Estado do slide atualmente maximizado pelo gesto de segurar. */
export interface HeldSlideTarget {
  slide: SlideItem;
  index: number;
  isActive: boolean;
  originSelector: string;
}

interface UseSlideHoldPreviewResult {
  heldSlide: HeldSlideTarget | null;
  getHoldHandlers: (target: HeldSlideTarget) => {
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => void;
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => void;
    onPointerUp: () => void;
    onPointerCancel: () => void;
    onContextMenu: (event: React.MouseEvent<HTMLElement>) => void;
  };
  closeHoldPreview: () => void;
  wasHoldTriggered: () => boolean;
}

/**
 * Controla a abertura e fechamento do preview maximizado por pressão contínua no carrossel remoto.
 *
 * @returns Estado do slide segurado, handlers de ponteiro e helper para ignorar o clique pós-hold.
 */
export function useSlideHoldPreview(): UseSlideHoldPreviewResult {
  const heldSlide = useSignal<HeldSlideTarget | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startPosRef = useRef<{ posX: number; posY: number } | null>(null);
  const didTriggerRef = useRef(false);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const closeHoldPreview = () => {
    clearTimer();
    startPosRef.current = null;
    if (heldSlide.value !== null) {
      heldSlide.value = null;
    }
  };

  useEffect(() => {
    if (!heldSlide.value) return;
    const handleRelease = () => {
      closeHoldPreview();
    };
    const preventScrollWhileHeld = (event: TouchEvent) => {
      event.preventDefault();
    };
    window.addEventListener('pointerup', handleRelease);
    window.addEventListener('touchend', handleRelease);
    window.addEventListener('touchcancel', handleRelease);
    window.addEventListener('touchmove', preventScrollWhileHeld, { passive: false });
    return () => {
      window.removeEventListener('pointerup', handleRelease);
      window.removeEventListener('touchend', handleRelease);
      window.removeEventListener('touchcancel', handleRelease);
      window.removeEventListener('touchmove', preventScrollWhileHeld);
    };
  });

  useEffect(() => clearTimer, []);

  const getHoldHandlers = (target: HeldSlideTarget) => ({
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      didTriggerRef.current = false;
      startPosRef.current = { posX: event.clientX, posY: event.clientY };
      clearTimer();
      timerRef.current = setTimeout(() => {
        didTriggerRef.current = true;
        heldSlide.value = target;
        timerRef.current = null;
      }, HOLD_DELAY_MS);
    },
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
      const origin = startPosRef.current;
      if (!origin || timerRef.current === null) return;
      const deltaX = Math.abs(event.clientX - origin.posX);
      const deltaY = Math.abs(event.clientY - origin.posY);
      if (deltaX > MOVE_CANCEL_PX || deltaY > MOVE_CANCEL_PX) {
        clearTimer();
        startPosRef.current = null;
      }
    },
    onPointerUp: () => {
      closeHoldPreview();
    },
    onPointerCancel: () => {
      // Only cancel a pending hold timer; once open, keep the preview visible until finger lifts (pointerup/touchend).
      if (heldSlide.value === null) {
        clearTimer();
        startPosRef.current = null;
      }
    },
    onContextMenu: (event: React.MouseEvent<HTMLElement>) => {
      event.preventDefault();
    },
  });

  const wasHoldTriggered = () => {
    const triggered = didTriggerRef.current;
    didTriggerRef.current = false;
    return triggered;
  };

  return {
    heldSlide: heldSlide.value,
    getHoldHandlers,
    closeHoldPreview,
    wasHoldTriggered,
  };
}
