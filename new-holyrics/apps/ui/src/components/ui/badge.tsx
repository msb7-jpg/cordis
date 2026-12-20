import type { HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@ui/lib/utils';

export const badgeVariants = cva(
  'inline-flex items-center gap-1 font-mono font-semibold uppercase tracking-wider border select-none shrink-0',
  {
    variants: {
      variant: {
        default: 'border-border bg-surface text-foreground-soft',
        secondary: 'border-border-strong bg-elevated text-foreground-secondary',
        outline: 'border-border bg-transparent text-muted-foreground',
        accent: 'border-accent/30 bg-accent/15 text-accent',
        positive: 'border-live/20 bg-live/10 text-live-foreground',
        warning: 'border-warning/30 bg-warning/15 text-warning-soft',
        destructive: 'border-destructive/30 bg-destructive/15 text-destructive-soft',
        info: 'border-info/30 bg-info/15 text-info-foreground',
      },
      size: {
        xs: 'rounded text-2xs px-1.5 py-0.5',
        sm: 'rounded text-caption px-2 py-0.5',
        pill: 'rounded-full text-2xs px-2.5 py-0.5',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'xs',
    },
  },
);

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

/**
 * Badge genérico para exibição de status, metadados e rótulos concisos.
 */
export function Badge({ className, variant, size, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, size }), className)} {...props} />;
}
