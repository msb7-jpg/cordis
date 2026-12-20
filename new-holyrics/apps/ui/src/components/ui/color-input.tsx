import type { InputHTMLAttributes, Ref } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@ui/lib/utils';

export const colorInputVariants = cva('rounded border border-border bg-surface p-0.5 cursor-pointer shrink-0', {
  variants: {
    size: {
      sm: 'h-6 w-8',
      default: 'h-7 w-10',
    },
  },
  defaultVariants: {
    size: 'default',
  },
});

export interface ColorInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'>,
    VariantProps<typeof colorInputVariants> {
  ref?: Ref<HTMLInputElement>;
}

/**
 * Seletor de cor nativo estilizado no padrão Slate Pro Studio.
 */
export function ColorInput({ className, size, ...props }: ColorInputProps) {
  return <input type="color" className={cn(colorInputVariants({ size }), className)} {...props} />;
}
