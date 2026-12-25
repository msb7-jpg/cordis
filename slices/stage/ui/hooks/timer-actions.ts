/**
 * @module slices/stage/ui/hooks/timer-actions
 * @description Helpers de validação, confirmação e envio de comandos do cronômetro sincronizado de palco.
 */

import { confirmDialog } from '@ui/core/dialog/dialog-store';
import { toast } from '@ui/components/ui/sonner';
import type { LiveStageState, StageTimerMode } from '../../contracts/stage-contracts';
import { stageService } from '../services/stage-service';
import { buildTimerPayload } from './timer-payload';

interface DispatchTimerParams {
  action: 'start' | 'reset';
  projectOnScreen: boolean;
  timer: LiveStageState['timer'];
  liveRemainingSeconds: number;
  mode: StageTimerMode;
  label: string;
  minutesRaw: string;
  targetTimeRaw: string;
  textBefore: string;
  textAfter: string;
}

function canResumeTimer(params: DispatchTimerParams): boolean {
  if (params.action !== 'start' || !params.projectOnScreen) return false;
  if (params.timer.isRunning && params.liveRemainingSeconds > 0) return true;
  return !params.timer.isRunning && (params.timer.pausedRemainingSeconds ?? 0) > 0;
}

async function confirmRunningReset(timer: LiveStageState['timer']): Promise<boolean> {
  if (!timer.isRunning) return true;
  return confirmDialog({
    title: 'Reiniciar Cronômetro',
    description: 'O cronômetro está em execução. Deseja realmente parar e reiniciar?',
    confirmLabel: 'Reiniciar',
    destructive: true,
  });
}

async function sendTimerPayload(params: DispatchTimerParams): Promise<{
  error: string | null;
  normalizedTarget?: string;
}> {
  const result = buildTimerPayload({
    action: params.action,
    mode: params.mode,
    label: params.label,
    minutesRaw: params.minutesRaw,
    targetTimeRaw: params.targetTimeRaw,
    textBefore: params.textBefore,
    textAfter: params.textAfter,
    projectOnScreen: params.projectOnScreen,
  });
  if (result.error || !result.payload) {
    const message = result.error ?? 'Parâmetros inválidos.';
    toast.error('Cronômetro inválido', { description: message });
    return { error: message };
  }
  await stageService.controlTimer(result.payload);
  if (params.action === 'start' && params.projectOnScreen) toast.success('Cronômetro projetado no telão.');
  return { error: null, normalizedTarget: result.normalizedTarget };
}

/**
 * Executa ação de iniciar/reprojetar (preservando tempo restante) ou reiniciar (com confirmação se ativo).
 *
 * @param params - Estado atual do cronômetro e parâmetros do formulário.
 * @returns Mensagem de erro opcional e horário alvo normalizado.
 */
export async function executeTimerDispatch(params: DispatchTimerParams): Promise<{
  error: string | null;
  normalizedTarget?: string;
}> {
  if (params.action === 'reset' && !(await confirmRunningReset(params.timer))) {
    return { error: null };
  }
  if (canResumeTimer(params)) {
    await stageService.controlTimer({
      action: 'start',
      label: params.label,
      textBefore: params.textBefore,
      textAfter: params.textAfter,
      projectOnScreen: true,
    });
    toast.info('Cronômetro projetado no telão.');
    return { error: null };
  }
  return sendTimerPayload(params);
}
