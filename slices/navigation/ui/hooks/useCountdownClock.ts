/**
 * @module slices/navigation/ui/hooks/useCountdownClock
 * @description Hook reativo para sincronizar segundos restantes de contagem regressiva no telão.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import { computeRemainingSeconds, type StageTimerState } from '@slices/stage/contracts/stage-contracts';

/**
 * Sincroniza a cada 250ms os segundos restantes de um cronômetro de palco para o overlay de projeção.
 *
 * @param timer - Estado opcional do cronômetro vindo do StageEngine.
 * @returns Total de segundos restantes atualizados.
 */
export function useCountdownClock(timer?: StageTimerState | null): number {
  const remainingSeconds = useSignal<number>(timer ? computeRemainingSeconds(timer) : 0);

  useEffect(() => {
    if (!timer) {
      remainingSeconds.value = 0;
      return;
    }

    const syncClock = () => {
      remainingSeconds.value = computeRemainingSeconds(timer);
    };

    syncClock();
    if (!timer.isRunning) return;

    const interval = window.setInterval(syncClock, 250);
    return () => window.clearInterval(interval);
  }, [timer, remainingSeconds]);

  return remainingSeconds.value;
}
