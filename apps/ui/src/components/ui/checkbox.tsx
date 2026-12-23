import type { InputHTMLAttributes, Ref } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@ui/lib/utils';

export const checkboxVariants = cva('shrink-0 cursor-pointer accent-live rounded border border-border bg-canvas', {
  variants: {
    size: {
      sm: 'h-3.5 w-3.5',
      default: 'h-4 w-4',
    },
  },
  defaultVariants: {
    size: 'sm',
  },
});

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'>,
    VariantProps<typeof checkboxVariants> {
  ref?: Ref<HTMLInputElement>;
}

/**
 * Caixa de seleção padronizada no padrão Slate Pro Studio.
 */
export function Checkbox({ className, size, ...props }: CheckboxProps) {
  return <input type="checkbox" className={cn(checkboxVariants({ size }), className)} {...props} />;
}
