import type { Ref, SelectHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@ui/lib/utils';

export const selectVariants = cva(
  'w-full rounded-md border text-foreground transition focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-border-focus disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-surface border-border',
        recessed: 'bg-canvas border-border',
      },
      size: {
        xs: 'h-6 px-2 text-caption',
        sm: 'h-7 px-2.5 text-xs',
        default: 'h-8 px-2.5 text-xs',
        touch: 'h-11 px-3 text-sm',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface SelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'>,
    VariantProps<typeof selectVariants> {
  ref?: Ref<HTMLSelectElement>;
}

/**
 * Campo select nativo estilizado com variantes genéricas no padrão Slate Pro Studio.
 */
export function Select({ className, variant, size, ...props }: SelectProps) {
  return <select className={cn(selectVariants({ variant, size }), className)} {...props} />;
}
