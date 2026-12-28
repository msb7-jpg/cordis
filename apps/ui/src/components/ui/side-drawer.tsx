import { useEffect, type ReactNode } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { cn } from '@ui/lib/utils';
import { STUDIO_TRANSITION } from './motion/tokens';

const ESCAPE_KEYS = new Set(['Escape']);

export interface SideDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  side?: 'left' | 'right';
  closeOnEscape?: boolean;
  testId?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Painel lateral não-modal (directional drawer) que desliza a partir da borda esquerda ou direita do container pai.
 * Sem `backdrop-filter` animado e com fechamento opcional por tecla `Escape`.
 */
export function SideDrawer({
  isOpen,
  onClose,
  side = 'right',
  closeOnEscape = true,
  testId,
  className,
  children,
}: SideDrawerProps) {
  useEffect(() => {
    if (!isOpen || !closeOnEscape) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (ESCAPE_KEYS.has(event.key)) {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, closeOnEscape, onClose]);

  const hiddenX = side === 'left' ? '-100%' : '100%';
  const edgeClass = side === 'left' ? 'left-0' : 'right-0';

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <m.div
          key={`side-drawer-${side}`}
          data-slot="side-drawer"
          data-testid={testId}
          initial={{ x: hiddenX, opacity: 0.6 }}
          animate={{ x: 0, opacity: 1, transition: STUDIO_TRANSITION.overlayIn }}
          exit={{ x: hiddenX, opacity: 0, transition: STUDIO_TRANSITION.overlayOut }}
          className={cn('absolute inset-y-0 z-20 flex h-full shadow-2xl will-change-transform', edgeClass, className)}
        >
          {children}
        </m.div>
      )}
    </AnimatePresence>
  );
}
