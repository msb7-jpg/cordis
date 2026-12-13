/**
 * @module slices/stage/ui/hooks/timer-payload
 * @description Validação e construção de payloads de comando do cronômetro de palco.
 */

import { normalizeTargetTime, type StageTimerMode, type TimerActionInput } from '../../contracts/stage-contracts';

/**
 * Parâmetros brutos do formulário de controle do cronômetro.
 */
interface TimerActionParams {
  action: 'start' | 'reset';
  mode: StageTimerMode;
  label: string;
  minutesRaw: string;
  targetTimeRaw: string;
  textBefore: string;
  textAfter: string;
  projectOnScreen: boolean;
}

/**
 * Resultado da validação do payload de comando do cronômetro.
 */
interface TimerPayloadResult {
  payload?: TimerActionInput;
  normalizedTarget?: string;
  error?: string;
}

function buildTargetTimePayload(
  params: TimerActionParams,
  projectionFlag: { projectOnScreen?: boolean },
): TimerPayloadResult {
  const normalized = normalizeTargetTime(params.targetTimeRaw);
  if (!normalized) {
    return { error: 'Informe um horário válido no formato H:mm ou HH:mm (ex: 7:30 ou 19:30).' };
  }
  return {
    normalizedTarget: normalized,
    payload: {
      action: params.action,
      mode: 'TARGET_TIME',
      label: params.label.trim() || 'Contagem Regressiva',
      targetTime: normalized,
      textBefore: params.textBefore,
      textAfter: params.textAfter,
      ...projectionFlag,
    },
  };
}

function isInvalidDurationMinutes(parsedMinutes: number): boolean {
  return !Number.isFinite(parsedMinutes) || parsedMinutes < 1 || parsedMinutes > 600;
}

function buildDurationPayload(
  params: TimerActionParams,
  projectionFlag: { projectOnScreen?: boolean },
): TimerPayloadResult {
  const parsedMinutes = Number(params.minutesRaw);
  if (params.action === 'start' && isInvalidDurationMinutes(parsedMinutes)) {
    return { error: 'Informe uma duração entre 1 e 600 minutos.' };
  }

  const validMinutes = params.action === 'start' ? parsedMinutes : Math.max(1, parsedMinutes || 30);
  return {
    payload: {
      action: params.action,
      mode: 'DURATION',
      label: params.label.trim() || 'Cronômetro',
      durationSeconds: Math.round(validMinutes * 60),
      textBefore: params.textBefore,
      textAfter: params.textAfter,
      ...projectionFlag,
    },
  };
}

/**
 * Valida entradas do operador e constrói o payload `TimerActionInput` para o daemon.
 *
 * @param params - Dados preenchidos no formulário de cronômetro.
 * @returns Payload validado ou mensagem de erro amigável.
 */
export function buildTimerPayload(params: TimerActionParams): TimerPayloadResult {
  const projectionFlag = params.action === 'start' ? { projectOnScreen: params.projectOnScreen } : {};
  if (params.mode === 'TARGET_TIME') {
    return buildTargetTimePayload(params, projectionFlag);
  }
  return buildDurationPayload(params, projectionFlag);
}
