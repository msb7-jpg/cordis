import type { HTMLAttributes } from 'react';
import { cn } from '@ui/lib/utils';

export interface PopoverMenuProps extends HTMLAttributes<HTMLDivElement> {
  align?: 'left' | 'right';
  width?: 'sm' | 'md' | 'lg' | 'xl';
}

/**
 * Painel flutuante padronizado para menus dropdown de barras de ferramentas.
 */
export function PopoverMenu({ align = 'left', width = 'md', className, ...props }: PopoverMenuProps) {
  const widthClass = width === 'sm' ? 'w-48' : width === 'lg' ? 'w-64' : width === 'xl' ? 'w-80' : 'w-56';
  const alignClass = align === 'right' ? 'right-0' : 'left-0';

  return (
    <div
      role="menu"
      className={cn(
        'absolute top-full z-50 mt-1.5 rounded-lg border border-border bg-canvas py-1 text-xs shadow-2xl',
        widthClass,
        alignClass,
        className,
      )}
      {...props}
    />
  );
}
