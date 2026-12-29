import { createContext, useContext, useId, type ButtonHTMLAttributes, type HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { m } from 'motion/react';
import { cn } from '@ui/lib/utils';
import { STUDIO_TRANSITION } from './motion/tokens';

const SegmentedControlContext = createContext<{ layoutId: string; isFull: boolean } | null>(null);

export const segmentedControlVariants = cva('rounded-lg border border-border bg-surface gap-0.5 shrink-0', {
  variants: {
    size: {
      default: 'p-1',
      sm: 'h-7 p-0.5',
    },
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
    size: 'default',
    layout: 'inline',
    tone: 'default',
  },
});

export interface SegmentedControlProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof segmentedControlVariants> {}

/**
 * Container para controles segmentados e abas de navegação interna com indicador deslizante compartilhado.
 */
export function SegmentedControl({
  className,
  size,
  layout,
  columns,
  tone,
  children,
  ...props
}: SegmentedControlProps) {
  const indicatorLayoutId = useId();
  const isFull = layout === 'full' || layout === 'grid';

  return (
    <SegmentedControlContext.Provider value={{ layoutId: indicatorLayoutId, isFull }}>
      <div
        data-slot="segmented-control"
        className={cn(segmentedControlVariants({ size, layout, columns, tone }), className)}
        {...props}
      >
        {children}
      </div>
    </SegmentedControlContext.Provider>
  );
}

export const segmentedControlItemVariants = cva(
  'relative flex items-center justify-center rounded-md font-medium transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-border-focus',
  {
    variants: {
      size: {
        default: '',
        sm: 'h-full py-0',
      },
      orientation: {
        horizontal: 'flex-row gap-1.5 px-2.5 py-1 text-xs',
        vertical: 'min-w-0 flex-col gap-0.5 overflow-hidden px-0.5 py-1.5 text-caption',
      },
      active: {
        true: 'text-foreground',
        false: 'text-muted-foreground hover:text-foreground-secondary',
      },
      highlighted: {
        true: 'bg-hover text-foreground ring-1 ring-border-focus',
        false: '',
      },
    },
    defaultVariants: {
      size: 'default',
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
 * Item de controle segmentado renderizado como `<button type="button">` com indicador ativo animado.
 */
export function SegmentedControlItem({
  className,
  size,
  orientation,
  active,
  highlighted,
  type = 'button',
  children,
  ...props
}: SegmentedControlItemProps) {
  const context = useContext(SegmentedControlContext);
  const indicatorLayoutId = context?.layoutId ?? null;
  const fullWidthClass = context?.isFull ? 'flex-1 min-w-0' : undefined;
  const contentClassName =
    orientation === 'vertical'
      ? 'relative z-10 flex w-full min-w-0 flex-col items-center justify-center gap-0.5'
      : 'relative z-10 flex flex-row items-center justify-center gap-1.5';

  return (
    <button
      data-slot="segmented-control-item"
      type={type}
      className={cn(
        segmentedControlItemVariants({ size, orientation, active, highlighted }),
        fullWidthClass,
        className,
      )}
      {...props}
    >
      {active && !highlighted && indicatorLayoutId && (
        <m.span
          layoutId={`segmented-indicator-${indicatorLayoutId}`}
          aria-hidden="true"
          transition={STUDIO_TRANSITION.tabSpring}
          className="pointer-events-none absolute inset-0 rounded-md bg-elevated shadow-sm"
        />
      )}
      {active && !highlighted && !indicatorLayoutId && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-md bg-elevated shadow-sm" />
      )}
      <span className={contentClassName}>{children}</span>
    </button>
  );
}
