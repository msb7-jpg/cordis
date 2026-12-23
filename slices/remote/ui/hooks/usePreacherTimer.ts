/**
 * @module slices/remote/ui/hooks/usePreacherTimer
 * @description Hook reativo de sincronização periódica do cronômetro do pregador.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import { computeRemainingSeconds, type LiveStageState } from '@slices/stage/contracts/stage-contracts';

/**
 * Sincroniza e retorna os segundos restantes do cronômetro de palco em intervalos de 250ms.
 *
 * @param timer - Estado do cronômetro de palco.
 * @returns Segundos restantes atualizados reativamente.
 */
export function usePreacherTimer(timer: LiveStageState['timer']): number {
  const remainingSeconds = useSignal<number>(computeRemainingSeconds(timer));

  useEffect(() => {
    const syncTimer = () => {
      remainingSeconds.value = computeRemainingSeconds(timer);
    };
    syncTimer();
    const interval = setInterval(syncTimer, 250);
    return () => clearInterval(interval);
  }, [timer, remainingSeconds]);

  return remainingSeconds.value;
}
