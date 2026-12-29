/**
 * @module apps/ui/src/components/ui/motion/SlidingHighlight
 * @description Indicador deslizante reutilizável (`layoutId`) que anima a transição de destaque entre linhas/cards irmãos.
 */

import { useId, type ReactNode } from 'react';
import { LayoutGroup, m } from 'motion/react';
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
 * Propriedades do escopo que isola transições `layoutId` entre listas irmãs.
 */
export interface SlidingHighlightScopeProps {
  scopeId?: string;
  children: ReactNode;
}

/**
 * Propriedades do destaque deslizante renderizado dentro de um card/linha `relative`.
 */
export interface SlidingHighlightProps extends VariantProps<typeof slidingHighlightVariants> {
  layoutId: string;
  className?: string;
}

const RADIUS_PX: Record<'md' | 'xl', number> = {
  md: 6,
  xl: 12,
};

/**
 * Agrupa irmãos com `SlidingHighlight` para evitar colisões de `layoutId` entre múltiplos painéis na mesma tela.
 */
export function SlidingHighlightScope({ scopeId, children }: SlidingHighlightScopeProps) {
  const generatedId = useId();
  return <LayoutGroup id={scopeId ?? generatedId}>{children}</LayoutGroup>;
}

/**
 * Renderiza uma moldura absoluta que desliza suavemente (transform/scale via GPU) até o item ativo.
 */
export function SlidingHighlight({ layoutId, tone = 'positive', radius = 'xl', className }: SlidingHighlightProps) {
  const resolvedRadius = radius ?? 'xl';
  return (
    <m.span
      layoutId={layoutId}
      aria-hidden="true"
      data-slot="sliding-highlight"
      transition={STUDIO_TRANSITION.tabSpring}
      style={{ borderRadius: RADIUS_PX[resolvedRadius] }}
      className={cn(slidingHighlightVariants({ tone, radius: resolvedRadius }), className)}
    />
  );
}
