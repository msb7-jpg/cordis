/**
 * @module ui/components/ui/slider
 * @description Controle deslizante baseado no shadcn/ui (Radix Slider) adaptado ao Slate Pro Studio.
 */

import type { ComponentProps } from 'react';
import { Slider as SliderPrimitive } from 'radix-ui';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@ui/lib/utils';

export const sliderTrackVariants = cva('relative grow overflow-hidden rounded-full bg-border-strong', {
  variants: {
    size: {
      sm: 'data-[orientation=horizontal]:h-1 data-[orientation=vertical]:w-1',
      default: 'data-[orientation=horizontal]:h-1.5 data-[orientation=vertical]:w-1.5',
    },
  },
  defaultVariants: {
    size: 'default',
  },
});

export const sliderThumbVariants = cva(
  'block shrink-0 rounded-full border border-primary bg-foreground-strong shadow-sm ring-border-focus/50 transition-[color,box-shadow,transform] hover:ring-4 focus-visible:outline-hidden focus-visible:ring-4 active:scale-95 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      size: {
        sm: 'size-3',
        default: 'size-3.5',
      },
    },
    defaultVariants: {
      size: 'default',
    },
  },
);

/** Propriedades da primitiva `Slider` (Radix Slider). */
export interface SliderProps
  extends ComponentProps<typeof SliderPrimitive.Root>,
    VariantProps<typeof sliderTrackVariants> {}

/**
 * Controle deslizante acessível (shadcn/ui Radix Slider) com suporte a um ou múltiplos thumbs.
 */
export function Slider({ className, defaultValue, value, min = 0, max = 100, size, ...props }: SliderProps) {
  const thumbValues = Array.isArray(value) ? value : Array.isArray(defaultValue) ? defaultValue : [min, max];

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      className={cn(
        'relative flex w-full cursor-pointer touch-none items-center select-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50',
        'data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-24 data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-col',
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track data-slot="slider-track" className={cn(sliderTrackVariants({ size }))}>
        <SliderPrimitive.Range
          data-slot="slider-range"
          className="absolute bg-primary data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full"
        />
      </SliderPrimitive.Track>
      {thumbValues.map((_, thumbIndex) => (
        <SliderPrimitive.Thumb
          data-slot="slider-thumb"
          key={thumbIndex}
          className={cn(sliderThumbVariants({ size }))}
        />
      ))}
    </SliderPrimitive.Root>
  );
}
