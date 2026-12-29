import { Radio } from '@ui/components/ui/icons';
import { cn } from '@ui/lib/utils';

/** Estado semântico opcional do indicador (`online`, `offline` ou `unconfigured`). */
export type LiveIndicatorStatus = 'online' | 'offline' | 'unconfigured';

export interface LiveIndicatorProps {
  variant?: 'icon' | 'dot';
  active?: boolean;
  status?: LiveIndicatorStatus;
  label?: string;
  title?: string;
  className?: string;
}

const DOT_STATUS_CLASSES: Readonly<Record<LiveIndicatorStatus, string>> = {
  online: 'bg-live animate-pulse',
  offline: 'bg-destructive',
  unconfigured: 'bg-faint-foreground',
};

const ICON_STATUS_CLASSES: Readonly<Record<LiveIndicatorStatus, string>> = {
  online: 'border-live/20 bg-live/10 text-live-foreground',
  offline: 'border-destructive/30 bg-destructive/10 text-destructive-foreground',
  unconfigured: 'border-border bg-surface-high text-muted-foreground',
};

const DEFAULT_STATUS_LABELS: Readonly<Record<LiveIndicatorStatus, string>> = {
  online: 'Ao vivo',
  offline: 'Offline',
  unconfigured: 'Não configurado',
};

/**
 * Indicador minimalista de estado ativo/ao vivo (suporta `online`, `offline` e `unconfigured`).
 */
export function LiveIndicator({
  variant = 'icon',
  active = true,
  status,
  label,
  title,
  className,
}: LiveIndicatorProps) {
  const resolvedStatus: LiveIndicatorStatus = status ?? (active ? 'online' : 'unconfigured');
  const resolvedLabel = label ?? DEFAULT_STATUS_LABELS[resolvedStatus];
  const resolvedTitle = title ?? (resolvedStatus === 'online' ? 'Ao vivo no telão' : resolvedLabel);

  if (variant === 'dot') {
    return (
      <span
        data-testid="live-indicator"
        data-status={resolvedStatus}
        role="status"
        aria-label={resolvedLabel}
        title={resolvedTitle}
        className={cn('inline-block h-1.5 w-1.5 shrink-0 rounded-full', DOT_STATUS_CLASSES[resolvedStatus], className)}
      />
    );
  }

  return (
    <span
      data-testid="live-indicator"
      data-status={resolvedStatus}
      role="status"
      aria-label={resolvedLabel}
      title={resolvedTitle}
      className={cn(
        'inline-flex items-center justify-center rounded-full border p-1',
        ICON_STATUS_CLASSES[resolvedStatus],
        className,
      )}
    >
      <Radio className={cn('h-3 w-3', resolvedStatus === 'online' && 'animate-pulse')} strokeWidth={2} />
    </span>
  );
}
