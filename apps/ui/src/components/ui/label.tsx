import type { LabelHTMLAttributes, ReactNode } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@ui/lib/utils';

export const labelVariants = cva('font-medium select-none', {
  variants: {
    size: {
      '2xs': 'text-2xs',
      caption: 'text-caption',
      xs: 'text-xs',
      sm: 'text-sm',
    },
    tone: {
      default: 'text-foreground-secondary',
      muted: 'text-muted-foreground',
      subtle: 'text-subtle-foreground',
    },
    uppercase: {
      true: 'uppercase tracking-wider font-semibold',
      false: '',
    },
  },
  defaultVariants: {
    size: 'xs',
    tone: 'muted',
    uppercase: false,
  },
});

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement>, VariantProps<typeof labelVariants> {}

/**
 * Rótulo tipográfico padronizado para formulários e cabeçalhos de seção.
 */
export function Label({ className, size, tone, uppercase, ...props }: LabelProps) {
  return <label className={cn(labelVariants({ size, tone, uppercase }), className)} {...props} />;
}

export interface FieldProps {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  reserveMessage?: boolean;
  htmlFor?: string;
  inline?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Container semântico de campo de formulário combinando rótulo, controle e mensagem de dica ou erro.
 */
export function Field({
  label,
  hint,
  error,
  reserveMessage = false,
  htmlFor,
  inline = false,
  className,
  children,
}: FieldProps) {
  return (
    <div className={cn(inline ? 'flex items-center justify-between gap-3' : 'flex flex-col gap-1', className)}>
      {label && (
        <Label htmlFor={htmlFor} size="xs" tone="muted">
          {label}
        </Label>
      )}
      {children}
      {error ? (
        <span role="alert" className="text-caption text-destructive-soft">
          {error}
        </span>
      ) : hint ? (
        <span className="text-caption text-subtle-foreground">{hint}</span>
      ) : reserveMessage ? (
        <span aria-hidden="true" className="text-caption">
          {'\u00A0'}
        </span>
      ) : null}
    </div>
  );
}
