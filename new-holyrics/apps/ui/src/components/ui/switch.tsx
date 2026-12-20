import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@ui/lib/utils';

export interface SwitchProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> {
  checked: boolean;
  onCheckedChange?: (nextChecked: boolean) => void;
}

/**
 * Interruptor binário acessível (role="switch") no padrão Slate Pro Studio.
 */
export function Switch({ checked, onCheckedChange, className, disabled, ...props }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange?.(!checked)}
      className={cn(
        'relative inline-flex h-5 w-10 shrink-0 cursor-pointer items-center rounded-full border transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-border-focus',
        checked ? 'border-accent/60 bg-elevated' : 'border-border bg-canvas',
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          'inline-block h-3.5 w-3.5 rounded-full transition-transform',
          checked ? 'translate-x-5 bg-accent shadow-sm' : 'translate-x-1 bg-muted-foreground',
        )}
      />
    </button>
  );
}
