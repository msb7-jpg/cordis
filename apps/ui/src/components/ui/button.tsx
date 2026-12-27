import type { ButtonHTMLAttributes, Ref } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@ui/lib/utils';

export const buttonVariants = cva(
  'inline-flex items-center justify-center rounded-md font-medium transition-[color,background-color,border-color,transform,box-shadow] duration-150 ease-out active:translate-y-px active:scale-[0.97] active:shadow-inner cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed disabled:active:translate-y-0 disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-border-focus',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary-hover border border-primary-hover',
        secondary: 'bg-surface text-foreground-secondary hover:bg-elevated border border-border',
        outline: 'border border-border text-foreground-soft hover:bg-elevated hover:text-foreground',
        overlay:
          'bg-transparent text-foreground-strong/75 hover:bg-foreground/10 hover:text-foreground-strong border border-foreground/10',
        ghost: 'border border-transparent text-muted-foreground hover:text-foreground hover:bg-elevated/60',
        subtle:
          'bg-elevated text-foreground-secondary hover:bg-hover hover:text-foreground border border-border-strong',
        accent: 'bg-accent-strong text-accent-foreground hover:bg-accent border border-accent-strong',
        'accent-subtle': 'bg-accent/15 text-accent-soft hover:bg-accent/25 border border-accent/30',
        destructive:
          'bg-destructive/15 text-destructive-foreground hover:bg-destructive/25 border border-destructive/30',
        'destructive-solid':
          'bg-destructive-strong text-foreground-strong hover:bg-destructive border border-destructive',
        positive: 'bg-live/15 text-live-foreground hover:bg-live/25 border border-live/30',
        warning: 'bg-warning/15 text-warning-foreground hover:bg-warning/25 border border-warning/30',
        menu: 'w-full justify-start text-left text-foreground-secondary hover:bg-elevated rounded-none font-normal',
        'menu-destructive':
          'w-full justify-start text-left text-destructive-soft hover:bg-destructive/10 rounded-none font-normal',
        unstyled: 'rounded-none border-0 bg-transparent text-inherit hover:bg-transparent',
      },
      size: {
        xs: 'h-6 px-2 text-caption gap-1',
        sm: 'h-7 px-2.5 text-xs gap-1.5',
        default: 'h-8 px-3 text-ui gap-1.5',
        lg: 'h-9 px-4 text-sm gap-2',
        touch: 'h-11 px-4 text-sm gap-2',
        tile: 'h-auto flex-col rounded-xl px-2 py-2.5 text-caption font-medium gap-1',
        xl: 'h-12 px-4 text-sm font-semibold gap-2',
        '2xl': 'h-14 px-4 text-sm font-semibold gap-2',
        'icon-xs': 'h-6 w-6 p-0',
        'icon-sm': 'h-7 w-7 p-0',
        icon: 'h-8 w-8 p-0',
        'icon-lg': 'h-9 w-9 p-0',
        menu: 'h-auto px-3 py-1.5 text-xs gap-2',
        fill: 'h-auto w-full justify-start p-0 text-left',
      },
      reveal: {
        always: '',
        hover: 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100',
      },
      pressed: {
        true: 'translate-y-px shadow-inner ring-1 ring-border-focus',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
      reveal: 'always',
      pressed: false,
    },
  },
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  ref?: Ref<HTMLButtonElement>;
}

/**
 * Botão atômico padronizado do Design System Slate Pro Studio.
 */
export function Button({ className, variant, size, reveal, pressed, type = 'button', ...props }: ButtonProps) {
  return (
    <button
      data-slot="button"
      type={type}
      className={cn(buttonVariants({ variant, size, reveal, pressed }), className)}
      {...props}
    />
  );
}
