import type { HTMLAttributes, TableHTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from 'react';
import { cn } from '@ui/lib/utils';

export function Table({ className, ...props }: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="w-full overflow-hidden rounded-lg border border-border bg-canvas">
      <table className={cn('w-full border-collapse text-left text-xs', className)} {...props} />
    </div>
  );
}

export function TableHeader({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead
      className={cn(
        'border-b border-border bg-surface text-caption font-mono uppercase text-muted-foreground',
        className,
      )}
      {...props}
    />
  );
}

export function TableBody({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody className={cn('divide-y divide-border-subtle', className)} {...props} />;
}

export function TableRow({ className, ...props }: HTMLAttributes<HTMLTableRowElement>) {
  return <tr className={cn('transition hover:bg-elevated/40', className)} {...props} />;
}

export function TableHead({ className, ...props }: ThHTMLAttributes<HTMLTableCellElement>) {
  return <th className={cn('px-4 py-2.5 font-semibold', className)} {...props} />;
}

export interface TableCellProps extends TdHTMLAttributes<HTMLTableCellElement> {
  mono?: boolean;
  tone?: 'default' | 'soft' | 'muted';
}

export function TableCell({ className, mono = false, tone = 'default', ...props }: TableCellProps) {
  const toneClass =
    tone === 'muted' ? 'text-muted-foreground' : tone === 'soft' ? 'text-foreground-soft' : 'text-foreground';
  return (
    <td
      className={cn('px-4 py-2.5', toneClass, mono && 'font-mono text-caption font-semibold', className)}
      {...props}
    />
  );
}
