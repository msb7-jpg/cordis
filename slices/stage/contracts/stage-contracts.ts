/**
 * @module slices/stage/contracts/stage-contracts
 * @description Contratos Zod v4 para o Monitor de Retorno de Palco (`/stage`), Alertas Lower Thirds e Cronômetros (RF-02, RF-24, RF-25).
 *
 * ## Responsabilidades:
 * - Modelar alertas sobrepostos de emergência (Lower Thirds) com fila e expiração.
 * - Modelar cronômetros de pregação e contagens regressivas (duração fixa ou horário alvo exato conforme `CountdownUtils.java`).
 * - Modelar recados diretos e discretos para o púlpito do pregador (`PastorMessage`).
 */

import { z } from 'zod';

/**
 * Schema Zod para o estilo visual do alerta Lower Third sobreposto no telão e no OBS.
 */
const AlertStyleSchema = z.enum(['classic', 'urgent', 'minimal']);

/**
 * Estilo visual do alerta Lower Third sobreposto no telão e no OBS.
 */
export type AlertStyle = z.infer<typeof AlertStyleSchema>;

/**
 * Schema Zod para alerta sobreposto de rodapé/topo (Lower Third - RF-24).
 */
const LowerThirdAlertSchema = z.object({
  id: z.string(),
  label: z.string().default('AVISO'),
  message: z.string().min(1),
  style: AlertStyleSchema.default('classic'),
  position: z.enum(['bottom', 'top']).default('bottom'),
  durationSeconds: z.number().min(3).max(600).default(15),
  createdAt: z.number(),
  expiresAt: z.number(),
});

/**
 * Alerta sobreposto de rodapé/topo (Lower Third - RF-24).
 */
export type LowerThirdAlert = z.infer<typeof LowerThirdAlertSchema>;

/**
 * Schema Zod para payload de criação de um novo alerta Lower Third.
 */
export const CreateAlertInputSchema = z.object({
  label: z.string().optional(),
  message: z.string().min(1),
  style: AlertStyleSchema.optional(),
  position: z.enum(['bottom', 'top']).optional(),
  durationSeconds: z.number().min(3).max(600).optional(),
});

/**
 * Payload de criação de um novo alerta Lower Third.
 */
export type CreateAlertInput = z.infer<typeof CreateAlertInputSchema>;

/**
 * Schema Zod para o modo de operação do cronômetro (baseado em `CountdownSettings.java`).
 */
const StageTimerModeSchema = z.enum(['DURATION', 'TARGET_TIME']);

/**
 * Modo de operação do cronômetro de palco.
 */
export type StageTimerMode = z.infer<typeof StageTimerModeSchema>;

/**
 * Aba contextual exibida no modal de controle de palco, cronômetros e alertas.
 */
export type StageModalTab = 'stage' | 'timer' | 'alerts';

/**
 * Normaliza horários no formato H:mm, HH:mm, H:mm:ss ou HH:mm:ss para HH:mm (ou HH:mm:ss).
 *
 * @param rawTime - Horário digitado pelo operador (ex: "7:30", "07:30", "19:30:00").
 * @returns Horário normalizado ou null se inválido.
 */
export function normalizeTargetTime(rawTime: string): string | null {
  const trimmed = rawTime.trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = match[3] !== undefined ? Number(match[3]) : null;

  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }

  if (seconds !== null && (!Number.isInteger(seconds) || seconds < 0 || seconds > 59)) {
    return null;
  }

  const base = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  return seconds !== null ? `${base}:${String(seconds).padStart(2, '0')}` : base;
}

/**
 * Estado do cronômetro sincronizado de palco e contagem regressiva (RF-25).
 */
const StageTimerStateSchema = z.object({
  isRunning: z.boolean(),
  mode: StageTimerModeSchema.default('DURATION'),
  label: z.string().default('Pregação'),
  durationSeconds: z.number().min(0).default(1800),
  targetTime: z.string().optional(), // Formato "HH:mm"
  startedAt: z.number().nullable().default(null),
  endTime: z.number().nullable().default(null),
  pausedRemainingSeconds: z.number().nullable().default(null),
  textBefore: z.string().default('Início em'),
  textAfter: z.string().default('Bem-vindos ao Culto'),
  zeroFill: z.boolean().default(true),
});

/**
 * Estado do cronômetro sincronizado de palco e contagem regressiva (RF-25).
 */
export type StageTimerState = z.infer<typeof StageTimerStateSchema>;

/**
 * Calcula os segundos restantes atuais de um cronômetro de palco com arredondamento decrescente limpo.
 *
 * @param timer - Estado do cronômetro (`StageTimerState`).
 * @param nowMs - Timestamp atual em milissegundos (padrão `Date.now()`).
 * @returns Total de segundos restantes (negativo caso tenha estourado).
 */
export function computeRemainingSeconds(timer: StageTimerState, nowMs: number = Date.now()): number {
  if (timer.isRunning && timer.endTime !== null) {
    const diffMs = timer.endTime - nowMs;
    return diffMs >= 0 ? Math.ceil(diffMs / 1000) : Math.floor(diffMs / 1000);
  }
  return timer.pausedRemainingSeconds ?? timer.durationSeconds;
}

/**
 * Calcula os segundos restantes até um horário específico "H:mm" / "HH:mm" / "HH:mm:ss"
 * (espelhando `CountdownUtils.getSecondsExact` do Holyrics).
 *
 * @param targetTime - Horário alvo no formato "H:mm", "HH:mm" ou "HH:mm:ss".
 * @param nowDate - Data de referência (padrão: `new Date()`).
 * @returns Total de segundos até o horário alvo.
 */
export function calculateSecondsUntilTargetTime(targetTime: string, nowDate: Date = new Date()): number {
  const normalized = normalizeTargetTime(targetTime);
  if (!normalized) {
    throw new Error('Horário alvo inválido. Use o formato H:mm ou HH:mm (ex: 7:30).');
  }

  const parts = normalized.split(':');
  const targetHour = parseInt(parts[0] || '0', 10);
  const targetMinute = parseInt(parts[1] || '0', 10);
  const targetSecond = parseInt(parts[2] || '0', 10);

  const targetTotalSeconds = targetHour * 3600 + targetMinute * 60 + targetSecond;
  const currentTotalSeconds = nowDate.getHours() * 3600 + nowDate.getMinutes() * 60 + nowDate.getSeconds();

  if (targetTotalSeconds <= currentTotalSeconds) {
    return targetTotalSeconds + 86400 - currentTotalSeconds;
  }
  return targetTotalSeconds - currentTotalSeconds;
}

/**
 * Formata uma duração em segundos no padrão tabular `MM:SS` ou `HH:MM:SS` (baseado em `CountdownUtils.formatTime`).
 *
 * @param rawSeconds - Segundos restantes (pode ser negativo caso o tempo tenha estourado).
 * @param zeroFill - Se deve preencher minutos com zero à esquerda.
 * @returns String formatada para exibição no cronômetro.
 */
export function formatCountdownTime(rawSeconds: number, zeroFill = true): string {
  const isNegative = rawSeconds < 0;
  const totalSeconds = Math.abs(Math.floor(rawSeconds));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const secStr = String(seconds).padStart(2, '0');
  const minStr = zeroFill || hours > 0 ? String(minutes).padStart(2, '0') : String(minutes);
  const prefix = isNegative ? '-' : '';

  if (hours > 0) {
    const hourStr = String(hours).padStart(2, '0');
    return `${prefix}${hourStr}:${minStr}:${secStr}`;
  }

  return `${prefix}${minStr}:${secStr}`;
}

/**
 * Schema Zod para comando de controle do cronômetro de palco.
 */
export const TimerActionInputSchema = z.object({
  action: z.enum(['start', 'pause', 'reset']),
  mode: StageTimerModeSchema.optional(),
  label: z.string().optional(),
  durationSeconds: z.number().min(1).max(86400).optional(),
  targetTime: z
    .string()
    .refine(value => normalizeTargetTime(value) !== null, {
      message: 'Horário alvo inválido. Use o formato H:mm ou HH:mm (ex: 7:30 ou 19:30).',
    })
    .optional(),
  textBefore: z.string().optional(),
  textAfter: z.string().optional(),
  projectOnScreen: z.boolean().optional(),
});

/**
 * Comando de controle do cronômetro de palco.
 */
export type TimerActionInput = z.infer<typeof TimerActionInputSchema>;

/**
 * Schema Zod para recado interno exclusivo do monitor de palco (`/stage`) e púlpito (`/remote/preacher`).
 */
const PastorMessageSchema = z.object({
  id: z.string(),
  message: z.string(),
  level: z.enum(['info', 'warning', 'urgent']).default('info'),
  createdAt: z.number(),
});

/**
 * Recado interno exclusivo para o monitor de palco (`/stage`) e púlpito (`/remote/preacher`).
 */
export type PastorMessage = z.infer<typeof PastorMessageSchema>;

/**
 * Schema Zod para o estado consolidado da fatia Stage transmitido via WebSocket e REST.
 */
export const LiveStageStateSchema = z.object({
  activeAlert: LowerThirdAlertSchema.nullable(),
  alertQueue: z.array(LowerThirdAlertSchema),
  timer: StageTimerStateSchema,
  pastorMessage: PastorMessageSchema.nullable(),
  uppercaseMode: z.boolean().default(false),
});

/**
 * Estado consolidado da fatia Stage transmitido via WebSocket e REST.
 */
export type LiveStageState = z.infer<typeof LiveStageStateSchema>;

export const INITIAL_LIVE_STAGE_STATE: LiveStageState = {
  activeAlert: null,
  alertQueue: [],
  timer: {
    isRunning: false,
    mode: 'DURATION',
    label: 'Pregação',
    durationSeconds: 1800,
    startedAt: null,
    endTime: null,
    pausedRemainingSeconds: 1800,
    textBefore: 'Início em',
    textAfter: 'Bem-vindos ao Culto',
    zeroFill: true,
  },
  pastorMessage: null,
  uppercaseMode: false,
};
