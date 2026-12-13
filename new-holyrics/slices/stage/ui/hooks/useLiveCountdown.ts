/**
 * @module slices/stage/ui/hooks/useLiveCountdown
 * @description Hook de atualização periódica do contador regressivo em tempo real.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import { computeRemainingSeconds, type StageTimerState } from '../../contracts/stage-contracts';

/**
 * Atualiza continuamente os segundos restantes de um `StageTimerState` a cada 250ms.
 *
 * @param timer - Estado sincronizado do cronômetro.
 * @returns Segundos restantes atualizados (pode ser negativo em overtime).
 */
export function useLiveCountdown(timer: StageTimerState): number {
  const liveRemainingSeconds = useSignal(computeRemainingSeconds(timer));

  useEffect(() => {
    const syncCountdown = () => {
      liveRemainingSeconds.value = computeRemainingSeconds(timer);
    };

    syncCountdown();
    const interval = window.setInterval(syncCountdown, 250);
    return () => window.clearInterval(interval);
  }, [timer, liveRemainingSeconds]);

  return liveRemainingSeconds.value;
}
