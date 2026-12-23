/**
 * @module slices/stage/ui/hooks/useStageClock
 * @description Hook de relógio local e contagem regressiva sincronizada para o Monitor de Palco.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import { computeRemainingSeconds, type StageTimerState } from '../../contracts/stage-contracts';

/**
 * Snapshot reativo do relógio local e dos segundos restantes do cronômetro de palco.
 */
interface StageClockSnapshot {
  clockText: string;
  remainingSeconds: number;
}

function formatLocalClock(date: Date): string {
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

/**
 * Mantém o relógio local e o cronômetro de palco sincronizados a cada 250ms.
 *
 * @param timer - Estado sincronizado do cronômetro de palco.
 * @returns Texto do relógio local e segundos restantes atualizados.
 */
export function useStageClock(timer: StageTimerState): StageClockSnapshot {
  const clockText = useSignal(formatLocalClock(new Date()));
  const remainingSeconds = useSignal(computeRemainingSeconds(timer));

  useEffect(() => {
    const syncClock = () => {
      const now = new Date();
      clockText.value = formatLocalClock(now);
      remainingSeconds.value = computeRemainingSeconds(timer, now.getTime());
    };

    syncClock();
    const interval = setInterval(syncClock, 250);
    return () => clearInterval(interval);
  }, [timer, clockText, remainingSeconds]);

  return {
    clockText: clockText.value,
    remainingSeconds: remainingSeconds.value,
  };
}
