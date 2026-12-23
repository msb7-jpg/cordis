import type { InputHTMLAttributes, Ref } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@ui/lib/utils';

export const sliderVariants = cva('cursor-pointer accent-accent disabled:opacity-50', {
  variants: {
    size: {
      sm: 'h-1',
      default: 'h-1.5',
    },
    orientation: {
      horizontal: 'w-full',
      vertical: 'h-24 w-1',
    },
  },
  defaultVariants: {
    size: 'default',
    orientation: 'horizontal',
  },
});

export interface SliderProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'>,
    VariantProps<typeof sliderVariants> {
  ref?: Ref<HTMLInputElement>;
}

/**
 * Controle deslizante (range) padronizado no padrão Slate Pro Studio.
 */
export function Slider({ className, size, orientation, ...props }: SliderProps) {
  return <input type="range" className={cn(sliderVariants({ size, orientation }), className)} {...props} />;
}
