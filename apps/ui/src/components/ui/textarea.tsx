import type { Ref, TextareaHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@ui/lib/utils';

export const textareaVariants = cva(
  'w-full rounded-md text-foreground placeholder:text-subtle-foreground border border-border transition focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-border-focus disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-surface',
        recessed: 'bg-canvas',
      },
      size: {
        sm: 'px-2.5 py-1.5 text-xs',
        default: 'px-3 py-2 text-xs',
        lg: 'px-3.5 py-2.5 text-sm',
      },
      resize: {
        none: 'resize-none',
        vertical: 'resize-y',
      },
      invalid: {
        true: 'border-destructive/80 ring-1 ring-destructive/40 focus:border-destructive focus:ring-destructive/60',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
      resize: 'none',
      invalid: false,
    },
  },
);

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement>,
    VariantProps<typeof textareaVariants> {
  ref?: Ref<HTMLTextAreaElement>;
}

/**
 * Campo de texto multilinhas padronizado no padrão Slate Pro Studio.
 */
export function Textarea({ className, variant, size, resize, invalid, ...props }: TextareaProps) {
  return (
    <textarea
      aria-invalid={invalid ? true : props['aria-invalid']}
      className={cn(textareaVariants({ variant, size, resize, invalid }), className)}
      {...props}
    />
  );
}
