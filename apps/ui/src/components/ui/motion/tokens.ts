import type { Transition } from 'motion/react';

/**
 * Curva de desaceleração canônica do Design System Slate Pro Studio.
 * Resposta imediata na cabine de operação ao vivo, sem overshoot exagerado.
 */
export const STUDIO_EASE = [0.22, 1, 0.36, 1] as const;

export const STUDIO_DURATION = {
  micro: 0.11,
  fast: 0.16,
  base: 0.22,
  ambient: 0.32,
} as const;

export const STUDIO_TRANSITION = {
  micro: { duration: STUDIO_DURATION.micro, ease: STUDIO_EASE },
  fast: { duration: STUDIO_DURATION.fast, ease: STUDIO_EASE },
  base: { duration: STUDIO_DURATION.base, ease: STUDIO_EASE },
  ambient: { duration: STUDIO_DURATION.ambient, ease: STUDIO_EASE },
  tactileSpring: { type: 'spring', stiffness: 460, damping: 36, mass: 0.75 },
  tabSpring: { type: 'spring', stiffness: 420, damping: 34, mass: 0.8 },
} as const satisfies Record<string, Transition>;

export const OVERLAY_OFFSET_PX = {
  top: -16,
  bottom: 16,
  subtle: 6,
  panel: 8,
} as const;
