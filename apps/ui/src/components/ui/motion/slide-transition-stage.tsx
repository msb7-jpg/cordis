/**
 * @module ui/components/ui/motion/slide-transition-stage
 * @description Palco encapsulado de transições configuráveis entre slides do telão (compositor-first, sem frame vazio).
 */

import type { ReactNode } from 'react';
import { AnimatePresence, m, type TargetAndTransition } from 'motion/react';
import { STUDIO_EASE } from './tokens';

/** Union unificada de presets suportados nos dois perfis de transição. */
export type SlideTransitionPreset = 'none' | 'fade' | 'slide' | 'zoom' | 'blur' | 'curtain' | 'iris' | 'cube';

/** Propriedades do palco de transição de slides. */
export interface SlideTransitionStageProps {
  /** Chave única do slide/conteúdo atual. */
  contentKey: string;
  /** Preset configurado (forçado a `'none'` quando `disabled` for `true`). */
  preset: SlideTransitionPreset;
  /** Duração da transição em milissegundos (`80..1000`). */
  durationMs: number;
  /** Direção relativa do avanço (`1` avançar, `-1` voltar). */
  direction?: 1 | -1;
  /** Desativa transições imediatamente (ex.: `performance.disableProjectorTransitions`). */
  disabled?: boolean;
  /** Conteúdo visual do slide. */
  children: ReactNode;
  /** Classes extras de layout. */
  className?: string;
}

function buildTransitionVariants(
  preset: SlideTransitionPreset,
  direction: 1 | -1,
): { initial: TargetAndTransition; animate: TargetAndTransition; exit: TargetAndTransition } {
  switch (preset) {
    case 'slide':
      return {
        initial: { opacity: 0, x: direction * 36 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: direction * -36 },
      };
    case 'zoom':
      return {
        initial: { opacity: 0, scale: 0.96 },
        animate: { opacity: 1, scale: 1 },
        exit: { opacity: 0, scale: 1.03 },
      };
    case 'blur':
      return {
        initial: { opacity: 0, filter: 'blur(8px)', scale: 0.99 },
        animate: { opacity: 1, filter: 'blur(0px)', scale: 1 },
        exit: { opacity: 0, filter: 'blur(8px)', scale: 1.01 },
      };
    case 'curtain':
      return {
        initial: { opacity: 1, clipPath: direction > 0 ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)' },
        animate: { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)' },
        exit: { opacity: 0 },
      };
    case 'iris':
      return {
        initial: { opacity: 0.2, clipPath: 'circle(0% at 50% 50%)' },
        animate: { opacity: 1, clipPath: 'circle(85% at 50% 50%)' },
        exit: { opacity: 0 },
      };
    case 'cube':
      return {
        initial: { opacity: 0, rotateY: direction * 68, scale: 0.94 },
        animate: { opacity: 1, rotateY: 0, scale: 1 },
        exit: { opacity: 0, rotateY: direction * -68, scale: 0.94 },
      };
    case 'fade':
    case 'none':
      return {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
      };
  }
}

/**
 * Executa transições suaves entre slides sobrepondo saída e entrada para evitar telas escuras intermediárias.
 */
export function SlideTransitionStage({
  contentKey,
  preset,
  durationMs,
  direction = 1,
  disabled = false,
  children,
  className = '',
}: SlideTransitionStageProps) {
  const effectivePreset: SlideTransitionPreset = disabled ? 'none' : preset;
  if (effectivePreset === 'none') {
    return <div className={`relative h-full w-full ${className}`}>{children}</div>;
  }

  const variants = buildTransitionVariants(effectivePreset, direction);
  const durationSec = Math.max(0.08, Math.min(1, durationMs / 1000));
  const usePerspective = effectivePreset === 'cube';

  return (
    <div
      className={`relative h-full w-full overflow-hidden ${className}`}
      style={usePerspective ? { perspective: '1200px' } : undefined}
    >
      <AnimatePresence initial={false} mode="sync">
        <m.div
          key={contentKey}
          initial={variants.initial}
          animate={variants.animate}
          exit={variants.exit}
          transition={{ duration: durationSec, ease: STUDIO_EASE }}
          className="absolute inset-0 h-full w-full will-change-transform"
        >
          {children}
        </m.div>
      </AnimatePresence>
    </div>
  );
}
