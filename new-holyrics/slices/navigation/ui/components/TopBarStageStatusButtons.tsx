/**
 * @module slices/navigation/ui/components/TopBarStageStatusButtons
 * @description Indicadores clicáveis na barra superior para cronômetro, recado de palco ou alerta ativo.
 */

import { Bell, Timer, Tv } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import type { StageModalTab } from '@slices/stage/contracts/stage-contracts';

interface TopBarStageStatusButtonsProps {
  hasRunningTimer: boolean;
  hasActivePastorMessage: boolean;
  hasActiveAlert: boolean;
  onOpenStageControl?: (tab?: StageModalTab) => void;
}

/**
 * Renderiza pílulas de status ativo de Palco, Cronômetro ou Alerta na TopBar.
 */
export function TopBarStageStatusButtons({
  hasRunningTimer,
  hasActivePastorMessage,
  hasActiveAlert,
  onOpenStageControl,
}: TopBarStageStatusButtonsProps) {
  if (!onOpenStageControl) return null;

  return (
    <>
      {hasRunningTimer && (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onOpenStageControl('timer')}
          title="Cronômetro em andamento — clique para controlar"
        >
          <Timer className="h-3.5 w-3.5 text-live-foreground" strokeWidth={1.75} />
          <span className="hidden md:inline">Timer</span>
        </Button>
      )}
      {hasActivePastorMessage && (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onOpenStageControl('stage')}
          title="Recado ativo no palco — clique para gerenciar"
        >
          <Tv className="h-3.5 w-3.5 text-warning-foreground" strokeWidth={1.75} />
          <span className="hidden md:inline">Recado</span>
        </Button>
      )}
      {hasActiveAlert && (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onOpenStageControl('alerts')}
          title="Alerta Lower Third ativo — clique para gerenciar"
        >
          <Bell className="h-3.5 w-3.5 text-destructive-foreground" strokeWidth={1.75} />
          <span className="hidden md:inline">Alerta</span>
        </Button>
      )}
    </>
  );
}
