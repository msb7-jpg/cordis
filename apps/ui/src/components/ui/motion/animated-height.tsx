import type { ReactNode } from 'react';
import { m } from 'motion/react';
import { cn } from '@ui/lib/utils';
import { useMeasuredHeight } from './hooks/use-measured-height';
import { STUDIO_TRANSITION } from './tokens';

export interface AnimatedHeightProps {
  className?: string;
  contentClassName?: string;
  children: ReactNode;
}

/**
 * Anima suavemente mudanças de altura de conteúdo (ex.: troca de abas em modais `height="content"`).
 * Não anima na primeira montagem (`initial={false}`) e respeita `prefers-reduced-motion`.
 */
export function AnimatedHeight({ className, contentClassName, children }: AnimatedHeightProps) {
  const { contentRef, measuredHeight } = useMeasuredHeight();

  return (
    <m.div
      data-slot="animated-height"
      initial={false}
      animate={measuredHeight !== null ? { height: measuredHeight } : undefined}
      transition={STUDIO_TRANSITION.tabSpring}
      className={cn('overflow-hidden', className)}
    >
      <div ref={contentRef} className={cn(contentClassName)}>
        {children}
      </div>
    </m.div>
  );
}
