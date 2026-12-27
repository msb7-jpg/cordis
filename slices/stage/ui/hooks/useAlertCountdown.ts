/**
 * @module slices/stage/ui/hooks/useAlertCountdown
 * @description Hook de contagem regressiva reativa para a barra de progresso e tempo restante do alerta ativo.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import type { LowerThirdAlert } from '../../contracts/stage-contracts';

/** Estado derivado do tempo restante do alerta ativo. */
export interface AlertCountdownState {
  remainingSeconds: number;
  progressPercent: number;
}

/**
 * Calcula tempo restante (s) e percentual de progresso (0–100) para um alerta Lower Third.
 *
 * @param alert - Alerta atualmente ativo na tela.
 * @returns Segundos restantes e percentual preenchido da barra de progresso.
 */
export function useAlertCountdown(alert: LowerThirdAlert): AlertCountdownState {
  const nowMs = useSignal(alert.createdAt);

  useEffect(() => {
    nowMs.value = Date.now();
    const intervalId = window.setInterval(() => {
      nowMs.value = Date.now();
    }, 100);
    return () => window.clearInterval(intervalId);
  }, [alert.id, alert.expiresAt, nowMs]);

  const totalMs = Math.max(alert.durationSeconds * 1000, alert.expiresAt - alert.createdAt, 1000);
  const remainingMs = Math.max(0, alert.expiresAt - nowMs.value);
  const remainingSeconds = Math.ceil(remainingMs / 1000);
  const progressPercent = Math.max(0, Math.min(100, (remainingMs / totalMs) * 100));

  return { remainingSeconds, progressPercent };
}
