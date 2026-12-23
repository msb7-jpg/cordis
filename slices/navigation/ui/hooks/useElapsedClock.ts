/**
 * @module slices/navigation/ui/hooks/useElapsedClock
 * @description Hook para acompanhar o tempo decorrido de projeção de um item ativo.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import type { MasterMode } from '@cordis/core';

/**
 * Calcula os segundos decorridos desde `projectedAt` enquanto o modo de projeção não estiver vazio.
 *
 * @param projectedAt - Timestamp de início da projeção do item atual.
 * @param mode - Modo mestre atual da tela.
 * @returns Quantidade de segundos decorridos.
 */
export function useElapsedClock(projectedAt: number | null | undefined, mode: MasterMode): number {
  const nowMs = useSignal<number>(projectedAt ?? 0);

  useEffect(() => {
    if (!projectedAt || mode === 'EMPTY') return;
    nowMs.value = Date.now();
    const timer = window.setInterval(() => {
      nowMs.value = Date.now();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [projectedAt, mode, nowMs]);

  if (!projectedAt || mode === 'EMPTY') {
    return 0;
  }
  return Math.max(0, Math.floor((nowMs.value - projectedAt) / 1000));
}
