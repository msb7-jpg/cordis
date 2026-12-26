/**
 * @module slices/stage/ui/hooks/useStageClock
 * @description Hook de relógio local e tempo decorrido da apresentação ativa para o Monitor de Palco.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import type { MasterMode } from '@cordis/core';

/**
 * Snapshot reativo do relógio local e dos segundos decorridos desde o início da apresentação atual.
 */
interface StageClockSnapshot {
  clockText: string;
  elapsedSeconds: number;
}

function formatLocalClock(date: Date): string {
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function computeElapsedSeconds(projectedAt: number | null | undefined, mode: MasterMode, nowMs: number): number {
  if (!projectedAt || mode === 'EMPTY') return 0;
  return Math.max(0, Math.floor((nowMs - projectedAt) / 1000));
}

/**
 * Mantém o relógio local e o tempo decorrido da apresentação sincronizados a cada 250ms.
 *
 * @param projectedAt - Timestamp de início da apresentação atual.
 * @param mode - Modo mestre ativo na projeção.
 * @returns Texto do relógio local e segundos decorridos.
 */
export function useStageClock(projectedAt: number | null | undefined, mode: MasterMode): StageClockSnapshot {
  const clockText = useSignal(formatLocalClock(new Date()));
  const elapsedSeconds = useSignal(0);

  useEffect(() => {
    const syncClock = () => {
      const now = new Date();
      clockText.value = formatLocalClock(now);
      elapsedSeconds.value = computeElapsedSeconds(projectedAt, mode, now.getTime());
    };

    syncClock();
    const interval = setInterval(syncClock, 250);
    return () => clearInterval(interval);
  }, [projectedAt, mode, clockText, elapsedSeconds]);

  return {
    clockText: clockText.value,
    elapsedSeconds: elapsedSeconds.value,
  };
}
