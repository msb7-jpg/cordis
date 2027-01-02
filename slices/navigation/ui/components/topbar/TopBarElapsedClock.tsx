/**
 * @module slices/navigation/ui/components/TopBarElapsedClock
 * @description Indicador ghost de tempo decorrido da projeção atual na barra superior.
 */

import type { ScreenState } from '@cordis/core';
import { Clock } from '@ui/components/ui/icons';
import { useElapsedClock } from '../../hooks/useElapsedClock';

/** Propriedades do relógio ghost de projeção na TopBar. */
interface TopBarElapsedClockProps {
  projectedAt?: number | null;
  mode?: ScreenState['mode'];
}

function formatElapsedProjection(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Renderiza o tempo decorrido do item em projeção em formato ghost na barra superior.
 */
export function TopBarElapsedClock({ projectedAt = null, mode = 'EMPTY' }: TopBarElapsedClockProps) {
  const elapsedSeconds = useElapsedClock(projectedAt, mode);
  if (mode === 'EMPTY' || !projectedAt) return null;

  return (
    <span
      data-testid="topbar-elapsed-clock"
      title="Tempo decorrido de projeção do item atual"
      className="flex shrink-0 items-center gap-1.5 px-1.5 font-mono text-caption tabular-nums text-muted-foreground"
    >
      <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
      <span>{formatElapsedProjection(elapsedSeconds)}</span>
    </span>
  );
}
