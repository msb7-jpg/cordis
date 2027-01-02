import type { HTMLAttributes, KeyboardEvent } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@ui/lib/utils';

const ACTIVATION_KEYS = new Set(['Enter', ' ']);

export const cardVariants = cva(
  'rounded-xl border transition-[transform,translate,scale,opacity,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] select-none',
  {
    variants: {
      variant: {
        default: 'bg-surface border-border text-foreground',
        elevated: 'bg-elevated border-border-strong text-foreground',
        recessed: 'bg-canvas border-border text-foreground',
        selected: 'bg-elevated border-accent-strong/60 ring-1 ring-accent-strong/40 text-foreground',
        active: 'bg-elevated border-border-focus ring-1 ring-border-focus text-foreground',
        positive:
          'bg-live/[0.04] border-live/45 ring-1 ring-live/20 shadow-[0_0_14px_-6px_rgba(16,185,129,0.2)] text-foreground',
        warning: 'bg-warning/10 border-warning/40 text-foreground',
        destructive: 'bg-destructive/10 border-destructive/40 text-foreground',
        info: 'bg-info/10 border-info/40 text-foreground',
        dashed: 'bg-transparent border-dashed border-border hover:border-border-strong text-muted-foreground',
        ghost: 'bg-transparent border-transparent hover:bg-elevated/60 text-foreground-soft',
        muted: 'bg-elevated/80 border-transparent text-foreground',
        strong: 'bg-hover/50 border-muted-foreground/50 text-foreground-strong',
      },
      padding: {
        none: 'p-0',
        xs: 'p-2',
        sm: 'p-2.5',
        md: 'p-3.5',
        lg: 'p-5',
      },
      gap: {
        none: '',
        '2xs': 'gap-0.5',
        xs: 'gap-1',
        sm: 'gap-2',
        md: 'gap-3',
        lg: 'gap-4',
      },
      ring: {
        none: '',
        accent: 'ring-2 ring-accent border-accent-strong',
      },
      interactive: {
        true: 'cursor-pointer hover:bg-elevated/80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-border-focus',
        false: '',
      },
      shadow: {
        none: '',
        sm: 'shadow-sm',
        lg: 'shadow-lg',
        '2xl': 'shadow-2xl',
      },
      dimmed: {
        true: 'opacity-40',
        soft: 'opacity-60 hover:opacity-100',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'default',
      padding: 'sm',
      gap: 'none',
      ring: 'none',
      interactive: false,
      shadow: 'none',
      dimmed: false,
    },
  },
);

export interface CardProps extends HTMLAttributes<HTMLDivElement>, VariantProps<typeof cardVariants> {}

/**
 * Cartão genérico para agrupamento de conteúdo, itens selecionáveis e metadados.
 */
export function Card({
  className,
  variant,
  padding,
  gap,
  ring,
  interactive,
  shadow,
  dimmed,
  onClick,
  onKeyDown,
  ...props
}: CardProps) {
  const isClickable = Boolean(interactive || onClick);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || !onClick) return;
    if (ACTIVATION_KEYS.has(event.key)) {
      event.preventDefault();
      onClick(event as unknown as Parameters<typeof onClick>[0]);
    }
  };

  return (
    <div
      data-slot="card"
      role={isClickable && !props.role ? 'button' : props.role}
      tabIndex={isClickable && props.tabIndex === undefined ? 0 : props.tabIndex}
      onClick={onClick}
      onKeyDown={isClickable ? handleKeyDown : onKeyDown}
      className={cn(cardVariants({ variant, padding, gap, ring, interactive: isClickable, shadow, dimmed }), className)}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="card-header"
      className={cn('flex items-center justify-between gap-2 pb-2 border-b border-border', className)}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      data-slot="card-title"
      className={cn('text-sm font-semibold tracking-tight text-foreground', className)}
      {...props}
    />
  );
}

export function CardDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p data-slot="card-description" className={cn('text-xs text-muted-foreground', className)} {...props} />;
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="card-content" className={cn('flex flex-col gap-2 min-w-0', className)} {...props} />;
}

export function CardFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="card-footer"
      className={cn('flex items-center justify-end gap-2 pt-2 border-t border-border', className)}
      {...props}
    />
  );
}
