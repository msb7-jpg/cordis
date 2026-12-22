/**
 * @module slices/stage/ui/components/TimerReadoutCard
 * @description Visor ao vivo tabular do cronômetro regressivo de palco.
 */

import { Timer } from '@ui/components/ui/icons';
import { Badge, type BadgeProps } from '@ui/components/ui/badge';
import { Surface, type SurfaceProps } from '@ui/components/ui/surface';
import { formatCountdownTime, type StageTimerState } from '../../contracts/stage-contracts';

/**
 * Propriedades do visor ao vivo do cronômetro regressivo.
 */
interface TimerReadoutCardProps {
  timer: StageTimerState;
  liveRemainingSeconds: number;
  isOvertime: boolean;
}

interface TimerReadoutAppearance {
  tone: SurfaceProps['tone'];
  border: SurfaceProps['border'];
  iconClass: string;
  readoutClass: string;
  badgeVariant: BadgeProps['variant'];
  badgeLabel: string;
}

function resolveTimerReadoutAppearance(isRunning: boolean, isOvertime: boolean): TimerReadoutAppearance {
  if (isOvertime) {
    return {
      tone: 'destructive',
      border: 'destructive',
      iconClass: 'text-destructive-foreground',
      readoutClass: 'text-destructive-soft',
      badgeVariant: 'destructive',
      badgeLabel: 'TEMPO ESGOTADO',
    };
  }
  if (isRunning) {
    return {
      tone: 'positive',
      border: 'positive',
      iconClass: 'text-live-foreground',
      readoutClass: 'text-foreground',
      badgeVariant: 'positive',
      badgeLabel: 'RODANDO',
    };
  }
  return {
    tone: 'base',
    border: 'all',
    iconClass: 'text-muted-foreground',
    readoutClass: 'text-foreground',
    badgeVariant: 'default',
    badgeLabel: 'PAUSADO',
  };
}

function formatTimerHeaderLabel(timer: StageTimerState): string {
  if (timer.mode === 'TARGET_TIME' && timer.targetTime) {
    return `${timer.label} · Alvo ${timer.targetTime}`;
  }
  return timer.label;
}

/**
 * Exibe a leitura tabular decrescente e o status atual do cronômetro de palco.
 */
export function TimerReadoutCard({ timer, liveRemainingSeconds, isOvertime }: TimerReadoutCardProps) {
  const appearance = resolveTimerReadoutAppearance(timer.isRunning, isOvertime);

  return (
    <Surface
      tone={appearance.tone}
      border={appearance.border}
      radius="xl"
      padding="x-md"
      className="flex items-center justify-between"
    >
      <div className="flex items-center gap-3">
        <Timer className={`h-5 w-5 ${appearance.iconClass}`} />
        <div className="flex flex-col">
          <span className="font-mono text-2xs uppercase tracking-wider text-muted-foreground">
            {formatTimerHeaderLabel(timer)}
          </span>
          <span
            data-testid="stage-modal-countdown-readout"
            className={`font-mono text-3xl font-bold tracking-tight tabular-nums ${appearance.readoutClass}`}
          >
            {formatCountdownTime(liveRemainingSeconds, timer.zeroFill)}
          </span>
        </div>
      </div>

      <Badge variant={appearance.badgeVariant}>{appearance.badgeLabel}</Badge>
    </Surface>
  );
}
