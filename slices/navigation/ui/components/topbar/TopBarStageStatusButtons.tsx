/**
 * @module slices/navigation/ui/components/TopBarStageStatusButtons
 * @description Indicadores clicáveis na barra superior para cronômetro, recado de palco ou alerta ativo.
 */

import { Bell, Timer, Tv } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';

interface TopBarStageStatusButtonsProps {
  hasRunningTimer: boolean;
  hasActivePastorMessage: boolean;
  hasActiveAlert: boolean;
  onOpenStageModal?: () => void;
  onOpenTimerModal?: () => void;
  onOpenAlertsModal?: () => void;
}

/**
 * Renderiza pílulas de status ativo de Palco, Cronômetro ou Alerta na TopBar.
 */
export function TopBarStageStatusButtons({
  hasRunningTimer,
  hasActivePastorMessage,
  hasActiveAlert,
  onOpenStageModal,
  onOpenTimerModal,
  onOpenAlertsModal,
}: TopBarStageStatusButtonsProps) {
  return (
    <>
      {hasRunningTimer && onOpenTimerModal && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onOpenTimerModal}
          title="Cronômetro em andamento — clique para controlar"
        >
          <Timer className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <span className="hidden xl:inline">Cronômetro</span>
        </Button>
      )}
      {hasActivePastorMessage && onOpenStageModal && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onOpenStageModal}
          title="Recado ativo no palco — clique para gerenciar"
        >
          <Tv className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <span className="hidden xl:inline">Recado</span>
        </Button>
      )}
      {hasActiveAlert && onOpenAlertsModal && (
        <Button variant="ghost" size="sm" onClick={onOpenAlertsModal} title="Alerta ativo — clique para gerenciar">
          <Bell className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <span className="hidden xl:inline">Alerta</span>
        </Button>
      )}
    </>
  );
}
