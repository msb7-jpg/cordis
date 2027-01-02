/**
 * @module slices/stage/ui/components/TimerReadoutCard
 * @description Visor ao vivo tabular do cronômetro regressivo de palco.
 */

import { Timer } from '@ui/components/ui/icons';
import { Surface, type SurfaceProps } from '@ui/components/ui/surface';
import { formatCountdownTime, type StageTimerState } from '../../../contracts/stage-contracts';

/**
 * Propriedades do visor ao vivo do cronômetro regressivo.
 */
interface TimerReadoutCardProps {
  timer: StageTimerState;
  liveRemainingSeconds: number;
  isOvertime: boolean;
}

/**
 * Exibe a leitura tabular decrescente do cronômetro de palco.
 */
export function TimerReadoutCard({ timer, liveRemainingSeconds, isOvertime }: TimerReadoutCardProps) {
  const isActive = timer.isRunning;
  const readoutTone: SurfaceProps['tone'] = isOvertime ? 'destructive' : isActive ? 'positive' : 'base';
  const readoutBorder: SurfaceProps['border'] = isOvertime ? 'destructive' : isActive ? 'positive' : 'all';
  const readoutClass = isOvertime
    ? 'text-destructive-soft'
    : isActive
      ? 'text-live-foreground'
      : 'text-muted-foreground';
  const iconClass = isOvertime
    ? 'text-destructive-foreground'
    : isActive
      ? 'text-live-foreground'
      : 'text-muted-foreground';

  return (
    <Surface tone={readoutTone} border={readoutBorder} radius="xl" padding="md" gap="sm" className="flex items-center">
      <Timer className={`h-5 w-5 shrink-0 ${iconClass}`} />
      <span
        data-testid="stage-modal-countdown-readout"
        className={`font-mono text-3xl font-bold tracking-tight tabular-nums ${readoutClass}`}
      >
        {formatCountdownTime(liveRemainingSeconds, timer.zeroFill)}
      </span>
    </Surface>
  );
}
