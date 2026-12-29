import type { ButtonHTMLAttributes } from 'react';
import { m } from 'motion/react';
import { cn } from '@ui/lib/utils';
import { STUDIO_TRANSITION } from './motion/tokens';

export interface SwitchProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> {
  checked: boolean;
  onCheckedChange?: (nextChecked: boolean) => void;
}

/**
 * Interruptor binário acessível (role="switch") no padrão Slate Pro Studio com transição spring.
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
        'relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-border-focus',
        checked ? 'border-live bg-live' : 'border-border bg-canvas',
        className,
      )}
      {...props}
    >
      <m.span
        initial={false}
        animate={{ x: checked ? 17 : 1 }}
        transition={STUDIO_TRANSITION.tactileSpring}
        className={cn(
          'inline-block h-4 w-4 rounded-full shadow-md shadow-black/40 transition-colors',
          checked ? 'bg-foreground-strong' : 'bg-foreground-soft/85',
        )}
      />
    </button>
  );
}
