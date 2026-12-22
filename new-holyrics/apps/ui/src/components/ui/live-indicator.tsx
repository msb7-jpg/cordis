import { Radio } from '@ui/components/ui/icons';
import { cn } from '@ui/lib/utils';

export interface LiveIndicatorProps {
  variant?: 'icon' | 'dot';
  className?: string;
}

/**
 * Indicador minimalista de transmissão ao vivo no telão, com animação sutil.
 */
export function LiveIndicator({ variant = 'icon', className }: LiveIndicatorProps) {
  if (variant === 'dot') {
    return (
      <span
        data-testid="live-indicator"
        role="status"
        aria-label="Ao vivo"
        title="Ao vivo no telão"
        className={cn('inline-block h-1.5 w-1.5 rounded-full bg-live animate-pulse shrink-0', className)}
      />
    );
  }

  return (
    <span
      data-testid="live-indicator"
      role="status"
      aria-label="Ao vivo"
      title="Ao vivo no telão"
      className={cn(
        'inline-flex items-center justify-center rounded-full bg-live/10 p-1 text-live-foreground border border-live/20',
        className,
      )}
    >
      <Radio className="h-3 w-3 animate-pulse" strokeWidth={2} />
    </span>
  );
}
