import type { HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@ui/lib/utils';

export const kbdVariants = cva(
  'inline-flex items-center justify-center rounded tabular-nums font-mono border select-none shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-foreground/[0.05] text-muted-foreground border-foreground/[0.08]',
        recessed: 'bg-foreground/[0.04] text-muted-foreground border-foreground/[0.08]',
        elevated: 'bg-foreground/[0.08] text-foreground-secondary border-foreground/[0.12] shadow-sm font-medium',
      },
      size: {
        xs: 'px-1.5 py-0.5 text-2xs tracking-wide',
        sm: 'px-2 py-0.5 text-caption tracking-wide',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'xs',
    },
  },
);

export interface KbdProps extends HTMLAttributes<HTMLElement>, VariantProps<typeof kbdVariants> {}

/**
 * Indicador visual para teclas e atalhos de teclado.
 */
export function Kbd({ className, variant, size, ...props }: KbdProps) {
  return <kbd className={cn(kbdVariants({ variant, size }), className)} {...props} />;
}
