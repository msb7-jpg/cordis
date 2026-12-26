import type { ReactNode } from 'react';
import { m } from 'motion/react';
import { cn } from '@ui/lib/utils';
import { STUDIO_TRANSITION } from './tokens';

export interface LayoutItemProps {
  isDragging?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Item reordenável com interpolação de posição suave (`layout="position"`) via GPU spring.
 * Mantém eventos HTML5 DnD nativos nos filhos intactos.
 */
export function LayoutItem({ isDragging = false, className, children }: LayoutItemProps) {
  return (
    <m.div
      data-slot="layout-item"
      layout="position"
      animate={{ scale: isDragging ? 1.02 : 1 }}
      transition={STUDIO_TRANSITION.tabSpring}
      className={cn(isDragging && 'relative z-10 shadow-xl', className)}
    >
      {children}
    </m.div>
  );
}
