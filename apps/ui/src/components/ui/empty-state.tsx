import type { MouseEventHandler, ReactNode } from 'react';
import { cn } from '@ui/lib/utils';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  variant?: 'plain' | 'dashed';
  size?: 'sm' | 'default' | 'lg';
  onClick?: MouseEventHandler<HTMLButtonElement>;
  dataNoMarquee?: boolean;
  className?: string;
}

/**
 * Estado vazio ou área de carregamento/dropzone semântica e acessível.
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  variant = 'plain',
  size = 'default',
  onClick,
  dataNoMarquee,
  className,
}: EmptyStateProps) {
  const paddingClass = size === 'sm' ? 'py-4' : size === 'lg' ? 'py-16' : 'py-8';
  const baseClass = cn(
    'flex w-full flex-col items-center justify-center gap-1.5 px-3 text-center text-xs text-subtle-foreground transition',
    paddingClass,
    variant === 'dashed' && 'rounded-lg border border-dashed border-border hover:border-border-strong',
    className,
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        data-no-marquee={dataNoMarquee ? 'true' : undefined}
        className={cn(
          baseClass,
          'cursor-pointer hover:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-border-focus',
        )}
      >
        {icon}
        <span className="font-medium text-muted-foreground">{title}</span>
        {description && <span className="text-caption text-subtle-foreground">{description}</span>}
      </button>
    );
  }

  return (
    <div data-no-marquee={dataNoMarquee ? 'true' : undefined} className={baseClass}>
      {icon}
      <span className="font-medium text-muted-foreground">{title}</span>
      {description && <span className="text-caption text-subtle-foreground">{description}</span>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
