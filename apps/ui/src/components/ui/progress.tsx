/**
 * @module ui/components/ui/progress
 * @description Barra de progresso linear acessível no padrão Slate Pro Studio.
 */

import { cn } from '@ui/lib/utils';

/** Propriedades da barra de progresso linear. */
export interface ProgressProps {
  /** Valor atual entre 0 e `max`. */
  value: number;
  /** Limite máximo da barra (padrão: `100`). */
  max?: number;
  /** Rótulo acessível opcional para leitores de tela. */
  ariaLabel?: string;
  /** Indica atividade contínua enquanto ainda não há fração concluída. */
  indeterminate?: boolean;
  /** Classes adicionais de layout no container externo. */
  className?: string;
}

/**
 * Renderiza uma barra de progresso linear horizontal GPU-composited (`scaleX`).
 */
export function Progress({ value, max = 100, ariaLabel, indeterminate = false, className }: ProgressProps) {
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.min(safeMax, Math.max(0, value));
  const ratio = indeterminate ? Math.max(clamped / safeMax, 0.18) : clamped / safeMax;

  return (
    <div
      data-slot="progress"
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={Math.round(clamped)}
      className={cn('relative h-1.5 w-full overflow-hidden rounded-full bg-elevated', className)}
    >
      <div
        data-slot="progress-indicator"
        data-indeterminate={indeterminate ? 'true' : undefined}
        className={cn(
          'h-full w-full origin-left rounded-full bg-accent transition-transform duration-200',
          indeterminate && 'animate-pulse',
        )}
        style={{ transform: `scaleX(${ratio})` }}
      />
    </div>
  );
}
