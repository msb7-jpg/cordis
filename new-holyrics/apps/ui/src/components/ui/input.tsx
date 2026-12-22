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
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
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
export function Input({ className, variant, size, type = 'text', ...props }: InputProps) {
  return <input type={type} className={cn(inputVariants({ variant, size }), className)} {...props} />;
}

export interface SearchInputProps extends InputProps {
  trailing?: ReactNode;
  containerClassName?: string;
}

/**
 * Campo de busca com ícone leading e slot opcional à direita (ex: Kbd ou botão limpar).
 */
export function SearchInput({ className, containerClassName, trailing, size, variant, ...props }: SearchInputProps) {
  return (
    <div className={cn('relative flex items-center w-full min-w-0', containerClassName)}>
      <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground shrink-0" />
      <Input
        type="text"
        variant={variant}
        size={size}
        className={cn('pl-8', trailing ? 'pr-12' : '', className)}
        {...props}
      />
      {trailing && <span className="absolute right-2 flex items-center">{trailing}</span>}
    </div>
  );
}
