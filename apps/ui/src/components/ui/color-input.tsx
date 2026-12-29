import type { InputHTMLAttributes, Ref } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@ui/lib/utils';

export const colorInputVariants = cva(
  'relative inline-flex aspect-square shrink-0 cursor-pointer overflow-hidden rounded-md shadow-md shadow-black/40 ring-1 ring-inset ring-white/10 transition-[opacity,box-shadow] hover:opacity-95 focus-within:ring-white/35',
  {
    variants: {
      size: {
        sm: 'h-6 w-6',
        default: 'h-7 w-7',
      },
    },
    defaultVariants: {
      size: 'default',
    },
  },
);

export interface ColorInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'>,
    VariantProps<typeof colorInputVariants> {
  ref?: Ref<HTMLInputElement>;
}

/**
 * Seletor de cor quadrado e arredondado com borda hairline quase invisível,
 * eliminando a moldura grossa nativa do navegador.
 */
export function ColorInput({ className, size, value, defaultValue, ...props }: ColorInputProps) {
  const swatchColor = typeof value === 'string' ? value : typeof defaultValue === 'string' ? defaultValue : '#000000';

  return (
    <span className={cn(colorInputVariants({ size }), className)} style={{ backgroundColor: swatchColor }}>
      <input
        type="color"
        value={value}
        defaultValue={defaultValue}
        className="h-full w-full cursor-pointer opacity-0"
        {...props}
      />
    </span>
  );
}
