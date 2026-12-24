/**
 * @module slices/stage/ui/components/TimerTabPanel
 * @description Aba de Cronômetro Regressivo de Palco e Contagem Regressiva até Horário Alvo.
 */

import { useSignal } from '@preact/signals-react';
import { Pause, RotateCcw, Trash2, Tv } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
import { Field } from '@ui/components/ui/label';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Surface } from '@ui/components/ui/surface';
import {
  calculateSecondsUntilTargetTime,
  normalizeTargetTime,
  type LiveStageState,
  type StageTimerMode,
} from '../../contracts/stage-contracts';
import { stageService } from '../services/stage-service';
import { useLiveCountdown } from '../hooks/useLiveCountdown';
import { buildTimerPayload } from '../hooks/timer-payload';
import { TimerModeInput } from './TimerModeInput';
import { TimerReadoutCard } from './TimerReadoutCard';

/**
 * Propriedades da aba de cronômetro regressivo de palco.
 */
interface TimerTabPanelProps {
  stageState: LiveStageState;
}

function resolveTargetPreviewSeconds(mode: StageTimerMode, targetTimeRaw: string): number | null {
  if (mode !== 'TARGET_TIME') return null;
  const normalized = normalizeTargetTime(targetTimeRaw);
  return normalized ? calculateSecondsUntilTargetTime(normalized) : null;
}

/**
 * Painel de cronômetros regressivos por duração ou horário alvo (`HH:mm` / `H:mm`).
 */
export function TimerTabPanel({ stageState }: TimerTabPanelProps) {
  const { timer } = stageState;
  const timerLabel = useSignal(timer.label || 'Cronômetro');
  const timerMinutes = useSignal('30');
  const targetTime = useSignal(timer.targetTime || '19:30');
  const timerMode = useSignal<StageTimerMode>(timer.mode || 'DURATION');
  const textBefore = useSignal(timer.textBefore || 'Início em');
  const textAfter = useSignal(timer.textAfter || 'Bem-vindos ao Culto');
  const timerError = useSignal<string | null>(null);

  const liveRemainingSeconds = useLiveCountdown(timer);
  const isOvertime = timer.isRunning && liveRemainingSeconds < 0;
  const targetPreviewSeconds = resolveTargetPreviewSeconds(timerMode.value, targetTime.value);

  const dispatchTimerAction = async (action: 'start' | 'reset', projectOnScreen = false) => {
    const result = buildTimerPayload({
      action,
      mode: timerMode.value,
      label: timerLabel.value,
      minutesRaw: timerMinutes.value,
      targetTimeRaw: targetTime.value,
      textBefore: textBefore.value,
      textAfter: textAfter.value,
      projectOnScreen,
    });

    if (result.error || !result.payload) {
      timerError.value = result.error ?? 'Parâmetros inválidos.';
      return;
    }

    timerError.value = null;
    if (action === 'start' && result.normalizedTarget) {
      targetTime.value = result.normalizedTarget;
    }
    await stageService.controlTimer(result.payload);
  };

  return (
    <Surface divided textSize="xs" className="flex flex-col">
      <div className="pb-5">
        <TimerReadoutCard timer={timer} liveRemainingSeconds={liveRemainingSeconds} isOvertime={isOvertime} />
      </div>

      <div className="flex flex-col gap-4 pt-5">
        <SegmentedControl tone="recessed" className="w-fit">
          <SegmentedControlItem
            active={timerMode.value === 'DURATION'}
            onClick={() => {
              timerMode.value = 'DURATION';
              timerError.value = null;
            }}
          >
            Contagem (Minutos)
          </SegmentedControlItem>
          <SegmentedControlItem
            active={timerMode.value === 'TARGET_TIME'}
            onClick={() => {
              timerMode.value = 'TARGET_TIME';
              timerError.value = null;
            }}
          >
            Até Horário (HH:mm)
          </SegmentedControlItem>
        </SegmentedControl>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Rótulo do Cronômetro">
            <Input
              value={timerLabel.value}
              onChange={event => {
                timerLabel.value = event.target.value;
              }}
              placeholder="Ex: Pregação, Início do Culto"
            />
          </Field>

          <TimerModeInput
            mode={timerMode.value}
            minutes={timerMinutes.value}
            targetTime={targetTime.value}
            hasError={Boolean(timerError.value)}
            targetPreviewSeconds={targetPreviewSeconds}
            onMinutesChange={value => {
              timerMinutes.value = value;
              timerError.value = null;
            }}
            onTargetTimeChange={value => {
              targetTime.value = value;
              timerError.value = null;
            }}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Texto acima (quando projetado)">
            <Input
              value={textBefore.value}
              onChange={event => {
                textBefore.value = event.target.value;
              }}
              placeholder="Ex: Início em"
            />
          </Field>
          <Field label="Texto final (ao zerar)">
            <Input
              value={textAfter.value}
              onChange={event => {
                textAfter.value = event.target.value;
              }}
              placeholder="Ex: Bem-vindos ao Culto"
            />
          </Field>
        </div>

        {timerError.value && <p className="text-caption font-medium text-destructive-foreground">{timerError.value}</p>}

        <div className="flex items-center justify-between gap-4 pt-2">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => void stageService.controlTimer({ action: 'pause' })}
              aria-label="Pausar cronômetro"
              title="Pausar"
            >
              <Pause className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => void dispatchTimerAction('reset')}
              aria-label="Reiniciar cronômetro"
              title="Reiniciar"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant={timer.isRunning ? 'destructive' : 'ghost'}
              size="sm"
              onClick={() => void dispatchTimerAction('reset')}
              aria-label="Limpar cronômetro"
              title="Parar e limpar cronômetro"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Limpar</span>
            </Button>
          </div>
          <Button size="lg" className="shrink-0" onClick={() => void dispatchTimerAction('start', true)}>
            <Tv className="h-3.5 w-3.5" />
            <span>Projetar</span>
          </Button>
        </div>
      </div>
    </Surface>
  );
}
