import type { ReactNode } from 'react';
import { AnimatePresence, LayoutGroup, m } from 'motion/react';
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

export interface MotionLayoutGroupProps {
  id: string;
  children: ReactNode;
}

/**
 * Escopa transições compartilhadas de `layoutId` e `layout` entre seções irmãs.
 */
export function MotionLayoutGroup({ id, children }: MotionLayoutGroupProps) {
  return <LayoutGroup id={id}>{children}</LayoutGroup>;
}

export interface LayoutSlotRowProps {
  layoutId?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Linha de lista ou cabeçalho de seção que desliza suavemente quando itens migram entre grupos.
 */
export function LayoutSlotRow({ layoutId, className, children }: LayoutSlotRowProps) {
  return (
    <m.div
      layout="position"
      layoutId={layoutId}
      transition={STUDIO_TRANSITION.tactileSpring}
      className={cn('relative will-change-transform', className)}
    >
      {children}
    </m.div>
  );
}

export interface AnimatedToolbarSlotsProps {
  children: ReactNode;
}

/**
 * Contêiner de presença para ícones dinâmicos na barra superior com expansão suave para a direita.
 */
export function AnimatedToolbarSlots({ children }: AnimatedToolbarSlotsProps) {
  return (
    <AnimatePresence initial={false} mode="popLayout">
      {children}
    </AnimatePresence>
  );
}

export interface AnimatedToolbarSlotProps {
  className?: string;
  children: ReactNode;
}

/**
 * Item animado individual de barra de ferramentas com entrada/saída suave e reposicionamento spring.
 */
export function AnimatedToolbarSlot({ className, children }: AnimatedToolbarSlotProps) {
  return (
    <m.div
      layout="position"
      initial={{ opacity: 0, scale: 0.72, x: -6 }}
      animate={{ opacity: 1, scale: 1, x: 0 }}
      exit={{ opacity: 0, scale: 0.72, x: -6 }}
      transition={STUDIO_TRANSITION.tactileSpring}
      className={cn('shrink-0 will-change-transform', className)}
    >
      {children}
    </m.div>
  );
}
