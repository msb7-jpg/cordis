/**
 * @module slices/stage/ui/components/TimerModeInput
 * @description Campo dinâmico de entrada de minutos ou horário alvo para o painel de cronômetro.
 */

import { Input } from '@ui/components/ui/input';
import { Field } from '@ui/components/ui/label';
import { PresencePanel } from '@ui/components/ui/motion/presence-primitives';
import { formatCountdownTime, type StageTimerMode } from '../../../contracts/stage-contracts';

interface TimerModeInputProps {
  mode: StageTimerMode;
  minutes: string;
  targetTime: string;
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
  targetPreviewSeconds,
  onMinutesChange,
  onTargetTimeChange,
}: TimerModeInputProps) {
  return (
    <PresencePanel contentKey={mode} speed="micro" mode="enter-only">
      {mode === 'DURATION' ? (
        <Field label="Minutos (a partir de agora)" hint={'\u00A0'}>
          <Input
            type="number"
            min={1}
            max={600}
            value={minutes}
            onChange={event => onMinutesChange(event.target.value)}
          />
        </Field>
      ) : (
        <Field
          label="Horário Alvo (ex: 7:30, 19:30)"
          hint={
            targetPreviewSeconds !== null ? `Duração calculada: ${formatCountdownTime(targetPreviewSeconds)}` : '\u00A0'
          }
        >
          <Input
            type="text"
            value={targetTime}
            onChange={event => onTargetTimeChange(event.target.value)}
            placeholder="Ex: 7:30 ou 19:30"
          />
        </Field>
      )}
    </PresencePanel>
  );
}
