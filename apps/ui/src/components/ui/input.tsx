import type { InputHTMLAttributes, ReactNode, Ref } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Search } from '@ui/components/ui/icons';
import { cn } from '@ui/lib/utils';

export const inputVariants = cva(
  'w-full rounded-md text-foreground placeholder:text-subtle-foreground border transition focus:outline-none focus:ring-1 focus:ring-border-focus disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-surface border-border focus:border-border-focus',
        recessed: 'bg-canvas border-border focus:border-border-focus',
        ghost: 'bg-transparent border-transparent hover:border-border focus:border-border-focus',
      },
      size: {
        xs: 'h-6 px-2 text-caption',
        sm: 'h-7 px-2.5 text-xs',
        default: 'h-8 px-3 text-xs',
        lg: 'h-9 px-3.5 text-sm',
        xl: 'h-11 px-4 text-sm',
      },
      invalid: {
        true: 'border-destructive/80 ring-1 ring-destructive/40 focus:border-destructive focus:ring-destructive/60',
        false: '',
      },
      mono: {
        true: 'font-mono',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
      invalid: false,
      mono: false,
    },
  },
);

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'>,
    VariantProps<typeof inputVariants> {
  ref?: Ref<HTMLInputElement>;
}

/**
 * Campo de texto padrão com variantes genéricas no padrão Slate Pro Studio.
 */
export function Input({ className, variant, size, invalid, mono, type = 'text', ...props }: InputProps) {
  return (
    <input
      type={type}
      aria-invalid={invalid ? true : props['aria-invalid']}
      className={cn(inputVariants({ variant, size, invalid, mono }), className)}
      {...props}
    />
  );
}

export interface SearchInputProps extends InputProps {
  trailing?: ReactNode;
  containerClassName?: string;
}

/**
 * Campo de busca com ícone leading e slot opcional à direita (ex: Kbd ou botão limpar).
 */
export function SearchInput({ className, containerClassName, trailing, size, variant, ...props }: SearchInputProps) {
  const isLarge = size === 'xl';
  return (
    <div className={cn('relative flex items-center w-full min-w-0', containerClassName)}>
      <Search
        className={cn(
          'pointer-events-none absolute text-muted-foreground shrink-0',
          isLarge ? 'left-3.5 h-4 w-4' : 'left-2.5 h-3.5 w-3.5',
        )}
      />
      <Input
        type="text"
        variant={variant}
        size={size}
        className={cn(isLarge ? 'pl-10' : 'pl-8', trailing ? 'pr-12' : '', className)}
        {...props}
      />
      {trailing && (
        <span className={cn('absolute flex items-center', isLarge ? 'right-2.5' : 'right-2')}>{trailing}</span>
      )}
    </div>
  );
}
