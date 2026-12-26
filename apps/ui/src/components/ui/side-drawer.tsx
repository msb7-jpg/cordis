import { useEffect, type ReactNode } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { cn } from '@ui/lib/utils';
import { STUDIO_TRANSITION } from './motion/tokens';

const ESCAPE_KEYS = new Set(['Escape']);

export interface SideDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  testId?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Painel lateral não-modal (directional drawer) que desliza a partir da borda direita do container pai.
 * Sem `backdrop-filter` animado e com fechamento por tecla `Escape`.
 */
export function SideDrawer({ isOpen, onClose, testId, className, children }: SideDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (ESCAPE_KEYS.has(event.key)) {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <m.div
          key="side-drawer"
          data-slot="side-drawer"
          data-testid={testId}
          initial={{ x: '100%', opacity: 0.6 }}
          animate={{ x: 0, opacity: 1, transition: STUDIO_TRANSITION.overlayIn }}
          exit={{ x: '100%', opacity: 0, transition: STUDIO_TRANSITION.overlayOut }}
          className={cn('absolute inset-y-0 right-0 z-20 flex h-full shadow-2xl will-change-transform', className)}
        >
          {children}
        </m.div>
      )}
    </AnimatePresence>
  );
}
