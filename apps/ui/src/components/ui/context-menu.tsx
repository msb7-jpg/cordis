import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { m } from 'motion/react';
import { cn } from '@ui/lib/utils';
import { Button } from './button';
import { Kbd } from './kbd';
import { STUDIO_TRANSITION } from './motion/tokens';
import { Separator } from './separator';

export interface ContextMenuProps {
  left: number;
  top: number;
  onClose: () => void;
  testId?: string;
  width?: 'sm' | 'md' | 'lg';
  portal?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Menu de contexto posicionado via coordenadas fixas com backdrop para fechamento externo.
 */
export function ContextMenu({
  left,
  top,
  onClose,
  testId,
  width = 'md',
  portal = false,
  className,
  children,
}: ContextMenuProps) {
  const widthClass = width === 'sm' ? 'w-44' : width === 'lg' ? 'w-60' : 'w-52';

  const content = (
    <>
      <div
        className="fixed inset-0 z-40"
        onClick={onClose}
        onContextMenu={event => {
          event.preventDefault();
          event.stopPropagation();
          onClose();
        }}
      />
      <m.div
        role="menu"
        data-testid={testId}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={STUDIO_TRANSITION.micro}
        style={{ left, top }}
        onClick={event => event.stopPropagation()}
        onContextMenu={event => {
          event.preventDefault();
          event.stopPropagation();
        }}
        className={cn('glass-menu fixed z-50 origin-top-left rounded-lg border py-1 text-xs', widthClass, className)}
      >
        {children}
      </m.div>
    </>
  );

  if (portal && typeof document !== 'undefined') {
    return createPortal(content, document.body);
  }
  return content;
}

export interface ContextMenuItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: ReactNode;
  shortcut?: string;
  destructive?: boolean;
}

/**
 * Item clicável de menu de contexto com ícone e atalho opcional.
 */
export function ContextMenuItem({
  icon,
  shortcut,
  destructive = false,
  className,
  children,
  ...props
}: ContextMenuItemProps) {
  return (
    <Button
      role="menuitem"
      variant={destructive ? 'menu-destructive' : 'menu'}
      size="menu"
      className={cn('justify-between', className)}
      {...props}
    >
      <span className="flex items-center gap-2 min-w-0">
        {icon && <span className="shrink-0">{icon}</span>}
        <span className="truncate">{children}</span>
      </span>
      {shortcut && (
        <Kbd variant="recessed" size="xs">
          {shortcut}
        </Kbd>
      )}
    </Button>
  );
}

export function ContextMenuSeparator({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <Separator decorative={false} spacing="xs" className={className} {...props} />;
}

export function ContextMenuLabel({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="context-menu-label"
      className={cn(
        'truncate px-3 py-1 text-2xs font-semibold uppercase tracking-wider text-subtle-foreground',
        className,
      )}
      {...props}
    />
  );
}
