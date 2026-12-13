/**
 * @module slices/stage/ui/components/TimerReadoutCard
 * @description Visor ao vivo tabular do cronômetro regressivo de palco.
 */

import { Timer } from 'lucide-react';
import { Badge } from '@ui/components/ui/badge';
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
  containerClass: string;
  iconClass: string;
  readoutClass: string;
  badgeVariant: 'danger' | 'success' | 'default';
  badgeLabel: string;
}

function resolveTimerReadoutAppearance(isRunning: boolean, isOvertime: boolean): TimerReadoutAppearance {
  if (isOvertime) {
    return {
      containerClass: 'border-red-500/40 bg-red-500/10',
      iconClass: 'text-red-400',
      readoutClass: 'text-red-300',
      badgeVariant: 'danger',
      badgeLabel: 'TEMPO ESGOTADO',
    };
  }
  if (isRunning) {
    return {
      containerClass: 'border-emerald-500/30 bg-emerald-500/10',
      iconClass: 'text-emerald-400',
      readoutClass: 'text-zinc-50',
      badgeVariant: 'success',
      badgeLabel: 'RODANDO',
    };
  }
  return {
    containerClass: 'border-zinc-800 bg-zinc-900',
    iconClass: 'text-zinc-400',
    readoutClass: 'text-zinc-50',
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
    <div className={`flex items-center justify-between rounded-xl border px-4 py-3 ${appearance.containerClass}`}>
      <div className="flex items-center gap-3">
        <Timer className={`h-5 w-5 ${appearance.iconClass}`} />
        <div className="flex flex-col">
          <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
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

      <div className="flex items-center gap-2">
        <Badge variant={appearance.badgeVariant}>{appearance.badgeLabel}</Badge>
      </div>
    </div>
  );
}
