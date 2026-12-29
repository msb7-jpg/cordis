/**
 * @module apps/ui/src/components/ui/motion/SlidingHighlight
 * @description Destaque reutilizável com fade in/out suave via GPU (`opacity`) para linhas e cards ativos.
 */

import type { ReactNode } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@ui/lib/utils';
import { STUDIO_TRANSITION } from './tokens';

const slidingHighlightVariants = cva('pointer-events-none absolute inset-0 z-0 border', {
  variants: {
    tone: {
      positive: 'bg-live/[0.04] border-live/45 ring-1 ring-live/20 shadow-[0_0_14px_-6px_rgba(16,185,129,0.2)]',
      active: 'bg-elevated border-border-focus ring-1 ring-border-focus',
      subtle: 'bg-elevated/80 border-border-strong',
    },
    radius: {
      md: 'rounded-md',
      xl: 'rounded-xl',
    },
  },
  defaultVariants: {
    tone: 'positive',
    radius: 'xl',
  },
});

/**
 * Propriedades do escopo de destaque entre listas irmãs.
 */
export interface SlidingHighlightScopeProps {
  scopeId?: string;
  children: ReactNode;
}

/**
 * Propriedades do destaque renderizado dentro de um card/linha `relative`.
 */
export interface SlidingHighlightProps extends VariantProps<typeof slidingHighlightVariants> {
  /** Mantido opcionalmente para compatibilidade sem acionar travessia `layoutId`. */
  layoutId?: string;
  /** Controla visibilidade com fade in/out suave (`opacity`). */
  active?: boolean;
  className?: string;
}

/**
 * Agrupa irmãos que utilizam `SlidingHighlight`.
 */
export function SlidingHighlightScope({ children }: SlidingHighlightScopeProps) {
  return <>{children}</>;
}

/**
 * Renderiza uma moldura absoluta que entra e sai com fade suave (`opacity`) sem atravessar a tela.
 */
export function SlidingHighlight({
  active = true,
  tone = 'positive',
  radius = 'xl',
  className,
}: SlidingHighlightProps) {
  return (
    <AnimatePresence initial={false}>
      {active && (
        <m.span
          key="highlight"
          aria-hidden="true"
          data-slot="sliding-highlight"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: STUDIO_TRANSITION.fast }}
          exit={{ opacity: 0, transition: STUDIO_TRANSITION.micro }}
          className={cn(slidingHighlightVariants({ tone, radius: radius ?? 'xl' }), className)}
        />
      )}
    </AnimatePresence>
  );
}
