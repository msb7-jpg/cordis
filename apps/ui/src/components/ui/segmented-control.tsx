import type { ButtonHTMLAttributes, HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@ui/lib/utils';

export const segmentedControlVariants = cva('rounded-lg border border-border bg-surface p-1 gap-0.5 shrink-0', {
  variants: {
    layout: {
      inline: 'inline-flex items-center',
      full: 'flex items-center w-full',
      grid: 'grid w-full',
    },
    columns: {
      2: 'grid-cols-2',
      3: 'grid-cols-3',
      4: 'grid-cols-4',
      6: 'grid-cols-6',
    },
    tone: {
      default: 'bg-surface/80 border-border-subtle',
      recessed: 'bg-canvas border-border',
    },
  },
  defaultVariants: {
    layout: 'inline',
    tone: 'default',
  },
});

export interface SegmentedControlProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof segmentedControlVariants> {}

/**
 * Container para controles segmentados e abas de navegação interna.
 */
export function SegmentedControl({ className, layout, columns, tone, ...props }: SegmentedControlProps) {
  return (
    <div
      data-slot="segmented-control"
      className={cn(segmentedControlVariants({ layout, columns, tone }), className)}
      {...props}
    />
  );
}

export const segmentedControlItemVariants = cva(
  'flex items-center justify-center rounded-md font-medium transition cursor-pointer select-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-border-focus',
  {
    variants: {
      orientation: {
        horizontal: 'flex-row gap-1.5 px-2.5 py-1 text-xs',
        vertical: 'flex-col gap-0.5 py-1.5 text-caption',
      },
      active: {
        true: 'bg-elevated text-foreground shadow-sm',
        false: 'text-muted-foreground hover:text-foreground-secondary',
      },
      highlighted: {
        true: 'bg-hover text-foreground ring-1 ring-border-focus',
        false: '',
      },
    },
    defaultVariants: {
      orientation: 'horizontal',
      active: false,
      highlighted: false,
    },
  },
);

export interface SegmentedControlItemProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof segmentedControlItemVariants> {}

/**
 * Item de controle segmentado renderizado como `<button type="button">` para
 * preservar semântica e contratos de acessibilidade.
 */
export function SegmentedControlItem({
  className,
  orientation,
  active,
  highlighted,
  type = 'button',
  ...props
}: SegmentedControlItemProps) {
  return (
    <button
      data-slot="segmented-control-item"
      type={type}
      className={cn(segmentedControlItemVariants({ orientation, active, highlighted }), className)}
      {...props}
    />
  );
}
