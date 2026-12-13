/**
 * @module slices/stage/ui/components/TimerTabPanel
 * @description Aba de Cronômetro Regressivo de Palco e Contagem Regressiva até Horário Alvo.
 */

import { useSignal } from '@preact/signals-react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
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

function TimerModeSwitch({
  mode,
  onSelectMode,
}: {
  mode: StageTimerMode;
  onSelectMode: (nextMode: StageTimerMode) => void;
}) {
  return (
    <div className="inline-flex w-fit items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 p-1">
      <Button size="sm" variant={mode === 'DURATION' ? 'activeInfo' : 'ghost'} onClick={() => onSelectMode('DURATION')}>
        Contagem (Minutos)
      </Button>
      <Button
        size="sm"
        variant={mode === 'TARGET_TIME' ? 'activeInfo' : 'ghost'}
        onClick={() => onSelectMode('TARGET_TIME')}
      >
        Até Horário (HH:mm)
      </Button>
    </div>
  );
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
    <div className="flex flex-col gap-4 text-xs">
      <TimerReadoutCard timer={timer} liveRemainingSeconds={liveRemainingSeconds} isOvertime={isOvertime} />

      <div className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-4">
        <TimerModeSwitch
          mode={timerMode.value}
          onSelectMode={nextMode => {
            timerMode.value = nextMode;
            timerError.value = null;
          }}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-zinc-400">Rótulo do Cronômetro</label>
            <Input
              value={timerLabel.value}
              onChange={event => {
                timerLabel.value = event.target.value;
              }}
              placeholder="Ex: Pregação, Início do Culto"
            />
          </div>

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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-zinc-400">Texto acima (quando projetado)</label>
            <Input
              value={textBefore.value}
              onChange={event => {
                textBefore.value = event.target.value;
              }}
              placeholder="Ex: Início em"
            />
          </div>
          <div>
            <label className="mb-1 block text-zinc-400">Texto final (ao zerar)</label>
            <Input
              value={textAfter.value}
              onChange={event => {
                textAfter.value = event.target.value;
              }}
              placeholder="Ex: Bem-vindos ao Culto"
            />
          </div>
        </div>

        {timerError.value && <p className="text-[11px] font-medium text-rose-400">{timerError.value}</p>}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button className="shrink-0 whitespace-nowrap px-4" onClick={() => void dispatchTimerAction('start', true)}>
            <Play className="h-3.5 w-3.5" />
            <span>Projetar</span>
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => void stageService.controlTimer({ action: 'pause' })}
            title="Pausar"
          >
            <Pause className="h-3.5 w-3.5" />
          </Button>
          <Button variant="outline" size="icon" onClick={() => void dispatchTimerAction('reset')} title="Reiniciar">
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
