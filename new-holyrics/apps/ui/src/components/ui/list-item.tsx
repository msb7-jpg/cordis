import type { HTMLAttributes, MouseEvent, ReactNode } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@ui/lib/utils';

export const listItemVariants = cva('group flex items-center justify-between rounded-md transition min-w-0', {
  variants: {
    variant: {
      default: 'text-foreground-soft hover:bg-elevated',
      bordered: 'border border-border bg-surface text-foreground-soft hover:bg-elevated',
      subtle: 'text-muted-foreground hover:bg-elevated/60 hover:text-foreground',
    },
    size: {
      xs: 'px-2 py-1 text-caption gap-1.5',
      sm: 'px-2.5 py-1.5 text-xs gap-2',
      md: 'px-2.5 py-2 text-xs gap-2',
    },
    active: {
      true: 'bg-elevated text-foreground-strong ring-1 ring-border-focus',
      false: '',
    },
  },
  defaultVariants: {
    variant: 'default',
    size: 'md',
    active: false,
  },
});

export interface ListItemProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'>,
    VariantProps<typeof listItemVariants> {
  leading?: ReactNode;
  trailing?: ReactNode;
  onSelect?: (event: MouseEvent<HTMLButtonElement>) => void;
  selectTitle?: string;
}

/**
 * Linha de lista acessível com slots leading/trailing irmãos do botão principal,
 * evitando aninhamento interativo (WCAG 2.1 AA).
 */
export function ListItem({
  className,
  variant,
  size,
  active,
  leading,
  trailing,
  onSelect,
  selectTitle,
  children,
  ...props
}: ListItemProps) {
  return (
    <div className={cn(listItemVariants({ variant, size, active }), className)} {...props}>
      {leading && <span className="flex items-center shrink-0">{leading}</span>}
      {onSelect ? (
        <button
          type="button"
          onClick={onSelect}
          title={selectTitle}
          className="flex flex-1 min-w-0 items-center gap-2 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-border-focus rounded"
        >
          {children}
        </button>
      ) : (
        <div className="flex flex-1 min-w-0 items-center gap-2">{children}</div>
      )}
      {trailing && <span className="flex items-center gap-1 shrink-0">{trailing}</span>}
    </div>
  );
}
