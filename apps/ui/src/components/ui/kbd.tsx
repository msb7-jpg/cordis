/**
 * @module ui/components/ui/kbd
 * @description Indicadores de teclas e combinações de atalho baseados no shadcn/ui Kbd.
 */

import type { ComponentProps, HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@ui/lib/utils';

export const kbdVariants = cva(
  'pointer-events-none inline-flex w-fit items-center justify-center gap-1 rounded-sm border font-mono font-medium tabular-nums select-none shrink-0 [&_svg:not([class*="size-"])]:size-3',
  {
    variants: {
      variant: {
        default: 'border-border-strong bg-elevated/80 text-muted-foreground shadow-[0_1px_0_rgba(255,255,255,0.06)]',
        recessed: 'border-border bg-surface text-muted-foreground',
        elevated: 'border-border-strong bg-hover text-foreground-secondary shadow-[0_1px_0_rgba(255,255,255,0.08)]',
      },
      size: {
        xs: 'h-4.5 min-w-4.5 px-1 text-2xs tracking-wide',
        sm: 'h-5 min-w-5 px-1.5 text-caption tracking-wide',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'xs',
    },
  },
);

/** Propriedades da tecla visual `Kbd`. */
export interface KbdProps extends HTMLAttributes<HTMLElement>, VariantProps<typeof kbdVariants> {}

/**
 * Indicador visual de tecla única no padrão shadcn/ui adaptado aos tokens Slate Pro Studio.
 */
export function Kbd({ className, variant, size, ...props }: KbdProps) {
  return <kbd data-slot="kbd" className={cn(kbdVariants({ variant, size }), className)} {...props} />;
}

/**
 * Agrupador horizontal para combinações de teclas (ex.: `Ctrl` + `K`).
 */
export function KbdGroup({ className, ...props }: ComponentProps<'span'>) {
  return <span data-slot="kbd-group" className={cn('inline-flex items-center gap-1', className)} {...props} />;
}
