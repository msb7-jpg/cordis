/**
 * @module slices/stage/daemon/stage-engine
 * @description Motor em tempo real para fila de alertas Lower Thirds, cronômetros sincronizados e recados de púlpito.
 *
 * ## Responsabilidades:
 * - Gerenciar a fila de alertas de emergência (RF-24) com avanço automático após expiração.
 * - Calcular contagens regressivas por duração determinada ou horário exato (`getSecondsExact` de `CountdownUtils.java` - RF-25).
 * - Formatar tempo (`MM:SS` ou `HH:MM:SS`) com suporte a saldo negativo quando o tempo do pregador estoura.
 * - Notificar ouvintes (WebSocket pub/sub) a cada mudança de estado.
 */

import type {
  CreateAlertInput,
  LiveStageState,
  LowerThirdAlert,
  PastorMessage,
  TimerActionInput,
} from '../contracts/stage-contracts';
import {
  CreateAlertInputSchema,
  INITIAL_LIVE_STAGE_STATE,
  TimerActionInputSchema,
  calculateSecondsUntilTargetTime,
  computeRemainingSeconds,
  formatCountdownTime,
  normalizeTargetTime,
} from '../contracts/stage-contracts';

export { calculateSecondsUntilTargetTime, formatCountdownTime };

/**
 * Callback notificado sempre que o estado consolidado de palco, alertas ou cronômetro muda.
 */
type StageStateListener = (state: LiveStageState) => void;

interface StageDefaults {
  uppercaseMode?: boolean;
  timer?: {
    durationSeconds?: number;
    textBefore?: string;
    textAfter?: string;
    zeroFill?: boolean;
  };
  alerts?: {
    style?: LowerThirdAlert['style'];
    position?: LowerThirdAlert['position'];
    durationSeconds?: number;
  };
}

function buildInitialStageState(defaults?: StageDefaults): LiveStageState {
  const base = structuredClone(INITIAL_LIVE_STAGE_STATE);
  if (!defaults) return base;
  const timer = defaults.timer ? { ...base.timer, ...defaults.timer } : base.timer;
  return {
    ...base,
    uppercaseMode: defaults.uppercaseMode ?? base.uppercaseMode,
    timer: { ...timer, pausedRemainingSeconds: timer.durationSeconds },
  };
}

function buildDefaultAlerts(defaults?: StageDefaults['alerts']) {
  return {
    style: defaults?.style ?? 'classic',
    position: defaults?.position ?? 'bottom',
    durationSeconds: defaults?.durationSeconds ?? 15,
  };
}

/**
 * Coordenador de estado em tempo real de Palco, Alertas e Cronômetros.
 */
export class StageEngine {
  private state: LiveStageState;
  private defaultAlerts: ReturnType<typeof buildDefaultAlerts>;
  private listeners: Set<StageStateListener> = new Set();
  private alertTimerHandle: ReturnType<typeof setTimeout> | null = null;

  /**
   * Inicializa o motor de palco aplicando padrões opcionais vindos de `settings.json`.
   *
   * @param defaults - Padrões opcionais de caixa alta, cronômetro e alertas.
   */
  constructor(defaults?: StageDefaults) {
    this.state = buildInitialStageState(defaults);
    this.defaultAlerts = buildDefaultAlerts(defaults?.alerts);
  }

  /**
   * Atualiza ao vivo os padrões de palco, cronômetro e alertas vindos de `settings.json`.
   *
   * @param defaults - Novos padrões de caixa alta, cronômetro e alertas.
   */
  applyDefaults(defaults?: StageDefaults): void {
    this.defaultAlerts = buildDefaultAlerts(defaults?.alerts);
    const nextTimer = defaults?.timer;
    const isIdle = !this.state.timer.isRunning;
    this.state = {
      ...this.state,
      uppercaseMode: defaults?.uppercaseMode ?? this.state.uppercaseMode,
      timer: nextTimer
        ? {
            ...this.state.timer,
            textBefore: nextTimer.textBefore ?? this.state.timer.textBefore,
            textAfter: nextTimer.textAfter ?? this.state.timer.textAfter,
            zeroFill: nextTimer.zeroFill ?? this.state.timer.zeroFill,
            durationSeconds:
              isIdle && nextTimer.durationSeconds !== undefined
                ? nextTimer.durationSeconds
                : this.state.timer.durationSeconds,
            pausedRemainingSeconds:
              isIdle && nextTimer.durationSeconds !== undefined
                ? nextTimer.durationSeconds
                : this.state.timer.pausedRemainingSeconds,
          }
        : this.state.timer,
    };
    this.notifyListeners();
  }

  /**
   * Retorna o estado atual consolidado de palco e alertas.
   *
   * @returns Snapshot imutável de `LiveStageState`.
   */
  getState(): LiveStageState {
    return this.state;
  }

  /**
   * Enfileira um novo alerta Lower Third e ativa imediatamente caso não haja outro alerta ativo.
   *
   * @param input - Dados do alerta a ser exibido.
   * @returns O alerta criado e validado.
   */
  enqueueAlert(input: CreateAlertInput): LowerThirdAlert {
    const parsed = CreateAlertInputSchema.parse(input);
    const now = Date.now();
    const durationSeconds = parsed.durationSeconds ?? this.defaultAlerts.durationSeconds;

    const alertItem: LowerThirdAlert = {
      id: `alert_${now}_${Math.random().toString(36).slice(2, 7)}`,
      label: parsed.label ?? 'AVISO IMPORTANTE',
      message: parsed.message,
      style: parsed.style ?? this.defaultAlerts.style,
      position: parsed.position ?? this.defaultAlerts.position,
      durationSeconds,
      createdAt: now,
      expiresAt: now + durationSeconds * 1000,
    };

    if (!this.state.activeAlert) {
      this.state = {
        ...this.state,
        activeAlert: alertItem,
      };
      this.scheduleAlertExpiration(durationSeconds * 1000);
    } else {
      this.state = {
        ...this.state,
        alertQueue: [...this.state.alertQueue, alertItem],
      };
    }

    this.notifyListeners();
    return alertItem;
  }

  /**
   * Encerra o alerta ativo imediatamente e avança para o próximo da fila (se existir).
   */
  dismissActiveAlert(): void {
    if (this.alertTimerHandle) {
      clearTimeout(this.alertTimerHandle);
      this.alertTimerHandle = null;
    }

    const [nextAlert, ...remainingQueue] = this.state.alertQueue;
    if (nextAlert) {
      const now = Date.now();
      const activatedNext: LowerThirdAlert = {
        ...nextAlert,
        createdAt: now,
        expiresAt: now + nextAlert.durationSeconds * 1000,
      };
      this.state = {
        ...this.state,
        activeAlert: activatedNext,
        alertQueue: remainingQueue,
      };
      this.scheduleAlertExpiration(activatedNext.durationSeconds * 1000);
    } else {
      this.state = {
        ...this.state,
        activeAlert: null,
      };
    }

    this.notifyListeners();
  }

  /**
   * Limpa todos os alertas ativos e pendentes na fila.
   */
  clearAllAlerts(): void {
    if (this.alertTimerHandle) {
      clearTimeout(this.alertTimerHandle);
      this.alertTimerHandle = null;
    }

    this.state = {
      ...this.state,
      activeAlert: null,
      alertQueue: [],
    };
    this.notifyListeners();
  }

  /**
   * Executa um comando no cronômetro sincronizado de palco (iniciar, pausar, resetar).
   *
   * @param input - Ação e parâmetros opcionais de configuração do timer.
   * @returns Novo estado do cronômetro.
   */
  controlTimer(input: TimerActionInput): LiveStageState['timer'] {
    const parsed = TimerActionInputSchema.parse(input);
    const now = Date.now();
    const currentTimer = this.state.timer;
    const nextTimer = this.computeNextTimerState(currentTimer, parsed, now);

    this.state = {
      ...this.state,
      timer: nextTimer,
    };

    this.notifyListeners();
    return this.state.timer;
  }

  private computeNextTimerState(
    currentTimer: LiveStageState['timer'],
    parsed: TimerActionInput,
    now: number,
  ): LiveStageState['timer'] {
    if (parsed.action === 'pause') {
      return {
        ...currentTimer,
        isRunning: false,
        pausedRemainingSeconds: computeRemainingSeconds(currentTimer, now),
        endTime: null,
      };
    }

    const commonFields = this.buildCommonTimerFields(currentTimer, parsed, now);

    if (parsed.action === 'reset') {
      return {
        ...commonFields,
        isRunning: false,
        startedAt: null,
        endTime: null,
        pausedRemainingSeconds: commonFields.durationSeconds,
      };
    }

    if (this.shouldPreserveRunningTimer(currentTimer, parsed, now)) {
      return {
        ...currentTimer,
        label: commonFields.label,
        textBefore: commonFields.textBefore,
        textAfter: commonFields.textAfter,
      };
    }

    const baseSeconds =
      commonFields.mode === 'TARGET_TIME' || parsed.durationSeconds !== undefined
        ? commonFields.durationSeconds
        : (currentTimer.pausedRemainingSeconds ?? commonFields.durationSeconds);

    return {
      ...commonFields,
      isRunning: true,
      startedAt: now,
      endTime: now + baseSeconds * 1000,
      pausedRemainingSeconds: null,
    };
  }

  private buildCommonTimerFields(currentTimer: LiveStageState['timer'], parsed: TimerActionInput, now: number) {
    const mode = parsed.mode ?? currentTimer.mode;
    const rawTargetTime = parsed.targetTime ?? currentTimer.targetTime;
    const normalizedTargetTime = rawTargetTime ? (normalizeTargetTime(rawTargetTime) ?? undefined) : undefined;
    const durationSeconds = this.resolveTimerDuration(
      mode,
      normalizedTargetTime,
      parsed.durationSeconds,
      currentTimer.durationSeconds,
      now,
    );
    return {
      ...currentTimer,
      mode,
      label: parsed.label ?? currentTimer.label,
      durationSeconds,
      targetTime: normalizedTargetTime,
      textBefore: parsed.textBefore ?? currentTimer.textBefore,
      textAfter: parsed.textAfter ?? currentTimer.textAfter,
    };
  }

  private shouldPreserveRunningTimer(timer: LiveStageState['timer'], parsed: TimerActionInput, now: number): boolean {
    if (parsed.action !== 'start' || !timer.isRunning || !timer.endTime || timer.endTime <= now) return false;
    return parsed.durationSeconds === undefined && parsed.targetTime === undefined;
  }

  private resolveTimerDuration(
    mode: LiveStageState['timer']['mode'],
    normalizedTargetTime: string | undefined,
    requestedDuration: number | undefined,
    fallbackDuration: number,
    now: number,
  ): number {
    if (mode !== 'TARGET_TIME') {
      return requestedDuration ?? fallbackDuration;
    }
    if (!normalizedTargetTime) {
      throw new Error('Informe um horário alvo válido no formato H:mm ou HH:mm (ex: 7:30).');
    }
    return calculateSecondsUntilTargetTime(normalizedTargetTime, new Date(now));
  }

  /**
   * Define ou limpa a mensagem interna exclusiva para o monitor do pastor no púlpito.
   *
   * @param message - Texto do recado (vazio ou null para limpar).
   * @param level - Nível de urgência visual (`info`, `warning`, `urgent`).
   * @returns A mensagem definida ou null.
   */
  setPastorMessage(message: string | null, level: PastorMessage['level'] = 'info'): PastorMessage | null {
    if (!message || !message.trim()) {
      this.state = {
        ...this.state,
        pastorMessage: null,
      };
      this.notifyListeners();
      return null;
    }

    const pastorMsg: PastorMessage = {
      id: `pmsg_${Date.now()}`,
      message: message.trim(),
      level,
      createdAt: Date.now(),
    };

    this.state = {
      ...this.state,
      pastorMessage: pastorMsg,
    };
    this.notifyListeners();
    return pastorMsg;
  }

  /**
   * Alterna o modo de letras em caixa alta no monitor de retorno (inspirado em `StageViewUtils.isUpperCase`).
   *
   * @param enabled - Se o texto do palco deve ser forçado em maiúsculas.
   */
  setUppercaseMode(enabled: boolean): void {
    this.state = {
      ...this.state,
      uppercaseMode: enabled,
    };
    this.notifyListeners();
  }

  /**
   * Inscreve um ouvinte para receber atualizações de estado do palco/alertas.
   *
   * @param listener - Callback acionado em cada transição.
   * @returns Função para remover a inscrição.
   */
  subscribe(listener: StageStateListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private scheduleAlertExpiration(delayMs: number): void {
    if (this.alertTimerHandle) {
      clearTimeout(this.alertTimerHandle);
    }
    this.alertTimerHandle = setTimeout(() => {
      this.dismissActiveAlert();
    }, delayMs);
  }

  private notifyListeners(): void {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }
}
