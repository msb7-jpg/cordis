import { useEffect, type ReactNode } from 'react';
import { LazyMotion, MotionConfig, MotionGlobalConfig, domMax } from 'motion/react';

export interface MotionProviderProps {
  children: ReactNode;
  reduceMotion?: boolean;
}

const DATASET_TRUE = 'true' as const;

/**
 * Indica se as animações estão configuradas para execução instantânea (ex.: harnesses de teste).
 */
export function isSkippingAnimations(): boolean {
  return (
    Boolean(MotionGlobalConfig.skipAnimations) ||
    (typeof document !== 'undefined' && document.documentElement.dataset.reduceMotion === DATASET_TRUE)
  );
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
 * Respeita `prefers-reduced-motion` automaticamente ou o modo de desempenho configurado pelo operador.
 */
export function MotionProvider({ children, reduceMotion = false }: MotionProviderProps) {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (reduceMotion) {
      document.documentElement.dataset.reduceMotion = 'true';
    } else {
      delete document.documentElement.dataset.reduceMotion;
    }
  }, [reduceMotion]);

  return (
    <MotionConfig reducedMotion={reduceMotion ? 'always' : 'user'}>
      <LazyMotion features={domMax}>{children}</LazyMotion>
    </MotionConfig>
  );
}
