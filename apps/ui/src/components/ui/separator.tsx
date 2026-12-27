/**
 * @module ui/components/ui/separator
 * @description Linha divisória baseada no shadcn/ui (Radix Separator) com variantes semânticas Slate Pro Studio.
 */

import type { ComponentProps } from 'react';
import { Separator as SeparatorPrimitive } from 'radix-ui';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@ui/lib/utils';

export const separatorVariants = cva('shrink-0 self-stretch', {
  variants: {
    orientation: {
      horizontal: '',
      vertical: '',
    },
    tone: {
      default: 'bg-border',
      subtle: 'bg-border-subtle',
      strong: 'bg-border-strong',
    },
    thickness: {
      hairline: '',
      thin: '',
      md: '',
    },
    inset: {
      none: '',
      sm: '',
      md: '',
      lg: '',
    },
    spacing: {
      none: '',
      xs: '',
      sm: '',
      md: '',
      lg: '',
    },
  },
  compoundVariants: [
    { orientation: 'horizontal', thickness: 'hairline', className: 'h-px' },
    { orientation: 'horizontal', thickness: 'thin', className: 'h-0.5' },
    { orientation: 'horizontal', thickness: 'md', className: 'h-1' },
    { orientation: 'vertical', thickness: 'hairline', className: 'w-px' },
    { orientation: 'vertical', thickness: 'thin', className: 'w-0.5' },
    { orientation: 'vertical', thickness: 'md', className: 'w-1' },
    { orientation: 'horizontal', inset: 'sm', className: 'mx-2' },
    { orientation: 'horizontal', inset: 'md', className: 'mx-4' },
    { orientation: 'horizontal', inset: 'lg', className: 'mx-6' },
    { orientation: 'vertical', inset: 'sm', className: 'my-2' },
    { orientation: 'vertical', inset: 'md', className: 'my-4' },
    { orientation: 'vertical', inset: 'lg', className: 'my-6' },
    { orientation: 'horizontal', spacing: 'xs', className: 'my-1' },
    { orientation: 'horizontal', spacing: 'sm', className: 'my-2' },
    { orientation: 'horizontal', spacing: 'md', className: 'my-3' },
    { orientation: 'horizontal', spacing: 'lg', className: 'my-4' },
    { orientation: 'vertical', spacing: 'xs', className: 'mx-1' },
    { orientation: 'vertical', spacing: 'sm', className: 'mx-2' },
    { orientation: 'vertical', spacing: 'md', className: 'mx-3' },
    { orientation: 'vertical', spacing: 'lg', className: 'mx-4' },
  ],
  defaultVariants: {
    orientation: 'horizontal',
    tone: 'default',
    thickness: 'hairline',
    inset: 'none',
    spacing: 'none',
  },
});

/** Propriedades da primitiva `Separator` (Radix + variantes Cordis). */
export interface SeparatorProps
  extends ComponentProps<typeof SeparatorPrimitive.Root>,
    Omit<VariantProps<typeof separatorVariants>, 'orientation'> {}

/**
 * Linha divisória (shadcn/ui Radix Separator) adaptada para os tokens do Slate Pro Studio.
 */
export function Separator({
  orientation = 'horizontal',
  tone,
  thickness,
  inset,
  spacing,
  decorative = true,
  className,
  ...props
}: SeparatorProps) {
  return (
    <SeparatorPrimitive.Root
      data-slot="separator"
      decorative={decorative}
      orientation={orientation}
      className={cn(separatorVariants({ orientation, tone, thickness, inset, spacing }), className)}
      {...props}
    />
  );
}
