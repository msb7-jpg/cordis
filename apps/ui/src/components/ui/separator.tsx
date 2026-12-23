import type { HTMLAttributes } from 'react';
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

export interface SeparatorProps extends HTMLAttributes<HTMLDivElement>, VariantProps<typeof separatorVariants> {
  /**
   * Quando `true` (padrão), oculta o separador de leitores de tela (`role="none"`).
   * Quando `false`, expõe `role="separator"` e `aria-orientation`.
   */
  decorative?: boolean;
}

/**
 * Linha divisória (hairline) genérica no padrão Slate Pro Studio para separar seções
 * sem acoplar bordas (`border-t`/`border-b`) aos containers pais.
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
    <div
      data-slot="separator"
      role={decorative ? 'none' : 'separator'}
      aria-orientation={decorative ? undefined : orientation === 'vertical' ? 'vertical' : 'horizontal'}
      className={cn(separatorVariants({ orientation, tone, thickness, inset, spacing }), className)}
      {...props}
    />
  );
}
