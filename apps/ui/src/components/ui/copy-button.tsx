import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from '@ui/components/ui/icons';
import { cn } from '@ui/lib/utils';
import { Button, type ButtonProps } from './button';
import { toast } from './sonner';

const DEFAULT_RESET_MS = 1800;

export interface CopyButtonProps extends Omit<ButtonProps, 'onClick' | 'children' | 'variant'> {
  value: string;
  label?: string;
  copiedLabel?: string;
  iconOnly?: boolean;
  resetMs?: number;
  variant?: ButtonProps['variant'];
}

/**
 * Botão padronizado de cópia para área de transferência com feedback positivo estável (sem layout shift)
 * e tratamento explícito de falha.
 */
export function CopyButton({
  value,
  label = 'Copiar',
  copiedLabel = 'Copiado',
  iconOnly = false,
  resetMs = DEFAULT_RESET_MS,
  variant = 'secondary',
  size = 'sm',
  className,
  disabled,
  ...props
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);
  const iconClass = size === 'xs' ? 'h-3 w-3' : 'h-3.5 w-3.5';

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
        timerRef.current = null;
      }, resetMs);
    } catch (error) {
      toast.error('Não foi possível copiar para a área de transferência', {
        description: error instanceof Error ? error.message : 'Verifique as permissões do navegador.',
      });
    }
  };

  return (
    <Button
      variant={copied ? 'positive' : variant}
      size={size}
      disabled={disabled || !value}
      onClick={() => void handleCopy()}
      aria-label={props['aria-label'] ?? (copied ? copiedLabel : label)}
      title={props.title ?? (iconOnly ? (copied ? copiedLabel : label) : undefined)}
      className={cn('shrink-0 whitespace-nowrap', className)}
      {...props}
    >
      {iconOnly ? (
        <span className="inline-grid items-center justify-center">
          <Check
            aria-hidden={!copied}
            className={cn(
              iconClass,
              'col-start-1 row-start-1 transition-[opacity,transform] duration-150 ease-out',
              copied ? 'scale-100 opacity-100' : 'scale-75 opacity-0',
            )}
          />
          <Copy
            aria-hidden={copied}
            className={cn(
              iconClass,
              'col-start-1 row-start-1 transition-[opacity,transform] duration-150 ease-out',
              copied ? 'scale-75 opacity-0' : 'scale-100 opacity-100',
            )}
          />
        </span>
      ) : (
        <span className="inline-grid items-center">
          <span
            aria-hidden={!copied}
            className={
              copied
                ? 'col-start-1 row-start-1 flex items-center justify-center gap-1.5 opacity-100'
                : 'pointer-events-none invisible col-start-1 row-start-1 flex items-center justify-center gap-1.5'
            }
          >
            <Check className={iconClass} />
            <span>{copiedLabel}</span>
          </span>
          <span
            aria-hidden={copied}
            className={
              copied
                ? 'pointer-events-none invisible col-start-1 row-start-1 flex items-center justify-center gap-1.5'
                : 'col-start-1 row-start-1 flex items-center justify-center gap-1.5 opacity-100'
            }
          >
            <Copy className={iconClass} />
            <span>{label}</span>
          </span>
        </span>
      )}
    </Button>
  );
}
