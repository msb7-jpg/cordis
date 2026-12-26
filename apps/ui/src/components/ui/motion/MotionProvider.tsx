import type { ReactNode } from 'react';
import { LazyMotion, MotionConfig, MotionGlobalConfig, domMax } from 'motion/react';

export interface MotionProviderProps {
  children: ReactNode;
}

/**
 * Indica se as animações estão configuradas para execução instantânea (ex.: harnesses de teste).
 */
export function isSkippingAnimations(): boolean {
  return Boolean(MotionGlobalConfig.skipAnimations);
}

/**
 * Configura a execução instantânea de animações (uso exclusivo em harnesses de teste).
 */
export function setSkipAnimations(skip: boolean): boolean {
  const previous = Boolean(MotionGlobalConfig.skipAnimations);
  MotionGlobalConfig.skipAnimations = skip;
  return previous;
}

/**
 * Provedor raiz do sistema de animações (`motion/react`).
 * Respeita `prefers-reduced-motion` automaticamente e carrega `domMax`
 * para suportar `AnimatePresence`, `layoutId` e colapsáveis `height: auto`.
 */
export function MotionProvider({ children }: MotionProviderProps) {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domMax}>{children}</LazyMotion>
    </MotionConfig>
  );
}
