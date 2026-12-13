/**
 * @module slices/stage/ui/components/TimerModeInput
 * @description Campo dinâmico de entrada de minutos ou horário alvo para o painel de cronômetro.
 */

import { Input } from '@ui/components/ui/input';
import { formatCountdownTime, type StageTimerMode } from '../../contracts/stage-contracts';

interface TimerModeInputProps {
  mode: StageTimerMode;
  minutes: string;
  targetTime: string;
  hasError: boolean;
  targetPreviewSeconds: number | null;
  onMinutesChange: (value: string) => void;
  onTargetTimeChange: (value: string) => void;
}

/**
 * Renderiza o input de duração em minutos ou o campo de horário alvo (`HH:mm`).
 */
export function TimerModeInput({
  mode,
  minutes,
  targetTime,
  hasError,
  targetPreviewSeconds,
  onMinutesChange,
  onTargetTimeChange,
}: TimerModeInputProps) {
  if (mode === 'DURATION') {
    return (
      <div>
        <label className="mb-1 block text-zinc-400">Minutos (a partir de agora)</label>
        <Input
          type="number"
          min={1}
          max={600}
          value={minutes}
          onChange={event => onMinutesChange(event.target.value)}
        />
      </div>
    );
  }

  return (
    <div>
      <label className="mb-1 block text-zinc-400">Horário Alvo (ex: 7:30, 19:30)</label>
      <Input
        type="text"
        value={targetTime}
        onChange={event => onTargetTimeChange(event.target.value)}
        placeholder="Ex: 7:30 ou 19:30"
        className={hasError ? 'border-rose-500/80' : undefined}
      />
      {targetPreviewSeconds !== null && (
        <p className="mt-1 text-[10px] font-mono text-zinc-400">
          Duração calculada: {formatCountdownTime(targetPreviewSeconds)}
        </p>
      )}
    </div>
  );
}
