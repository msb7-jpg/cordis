import type { ReactNode } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { cn } from '@ui/lib/utils';
import { OVERLAY_OFFSET_PX, STUDIO_TRANSITION } from './motion/tokens';

export interface PopoverMenuProps {
  align?: 'left' | 'right';
  width?: 'sm' | 'md' | 'lg' | 'xl';
  testId?: string;
  className?: string;
  children?: ReactNode;
}

/**
 * Painel flutuante padronizado para menus dropdown de barras de ferramentas com reveal suave.
 */
export function PopoverMenu({ align = 'left', width = 'md', testId, className, children }: PopoverMenuProps) {
  const widthClass = width === 'sm' ? 'w-48' : width === 'lg' ? 'w-64' : width === 'xl' ? 'w-80' : 'w-56';
  const alignClass = align === 'right' ? 'right-0' : 'left-0';
  const originClass = align === 'right' ? 'origin-top-right' : 'origin-top-left';

  return (
    <m.div
      role="menu"
      data-testid={testId}
      initial={{ opacity: 0, scale: 0.96, y: -OVERLAY_OFFSET_PX.subtle }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, y: -OVERLAY_OFFSET_PX.subtle }}
      transition={STUDIO_TRANSITION.micro}
      style={{ contain: 'layout paint' }}
      className={cn(
        'glass-menu absolute top-full z-50 mt-1.5 rounded-lg border py-1 text-xs will-change-transform',
        originClass,
        widthClass,
        alignClass,
        className,
      )}
    >
      {children}
    </m.div>
  );
}

export interface PopoverMenuPresenceProps extends PopoverMenuProps {
  isOpen: boolean;
}

/**
 * Versão controlada de `PopoverMenu` com `AnimatePresence` encapsulado para animar entrada e saída.
 */
export function PopoverMenuPresence({ isOpen, ...props }: PopoverMenuPresenceProps) {
  return <AnimatePresence initial={false}>{isOpen && <PopoverMenu key="popover-menu" {...props} />}</AnimatePresence>;
}
