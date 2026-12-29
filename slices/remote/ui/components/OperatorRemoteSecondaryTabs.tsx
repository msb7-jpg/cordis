/**
 * @module slices/remote/ui/components/OperatorRemoteSecondaryTabs
 * @description Abas secundárias (Culto, Bíblia Unificada e Alertas) do console web móvel do operador.
 */

import { useSignal } from '@preact/signals-react';
import { Bell } from '@ui/components/ui/icons';
import type { ActionCommand, ScreenState } from '@cordis/core';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
import { Surface } from '@ui/components/ui/surface';
import { useAddLiturgyItemMutation, useCurrentLiturgyQuery } from '@slices/liturgy/ui/queries/liturgy-queries';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { stageService } from '@slices/stage/ui/services/stage-service';
import { OperatorRemoteBibleTab } from './OperatorRemoteBibleTab';
import { OperatorRemoteLiturgyTab } from './OperatorRemoteLiturgyTab';

/**
 * Propriedades das abas secundárias do console web móvel do operador.
 */
interface OperatorRemoteSecondaryTabsProps {
  activeTab: 'liturgy' | 'bible' | 'alerts';
  state?: ScreenState;
  stageState?: LiveStageState;
  dispatch: (command: ActionCommand) => void;
}

const ALERT_DURATION_OPTIONS = [10, 15, 30] as const;

/**
 * Renderiza o conteúdo das abas de Culto, Bíblia Inteligente e Alertas no console móvel.
 */
export function OperatorRemoteSecondaryTabs({
  activeTab,
  state,
  stageState,
  dispatch,
}: OperatorRemoteSecondaryTabsProps) {
  const alertInput = useSignal('');
  const alertDuration = useSignal<number>(15);
  const { data: liturgy } = useCurrentLiturgyQuery();
  const { mutate: addLiturgyItem } = useAddLiturgyItemMutation();

  const handleSendQuickAlert = async () => {
    const message = alertInput.value.trim();
    if (!message) return;
    await stageService.triggerAlert({
      label: 'AVISO DA CABINE',
      message,
      style: 'urgent',
      durationSeconds: alertDuration.value,
    });
    alertInput.value = '';
  };

  if (activeTab === 'liturgy') {
    return <OperatorRemoteLiturgyTab liturgy={liturgy} state={state} stageState={stageState} dispatch={dispatch} />;
  }

  if (activeTab === 'bible') {
    return (
      <OperatorRemoteBibleTab
        state={state}
        dispatch={dispatch}
        onAddBibleItem={(reference, version) =>
          addLiturgyItem({
            item: { id: `item-bible-${Date.now()}`, type: 'BIBLE', title: `Leitura: ${reference}`, reference, version },
          })
        }
      />
    );
  }

  return (
    <Surface tone="base" border="all" radius="xl" padding="md" gap="md" className="flex flex-col">
      <span className="text-xs font-semibold uppercase text-warning-foreground">Alerta Rápido</span>
      <Input
        value={alertInput.value}
        onChange={event => {
          alertInput.value = event.target.value;
        }}
        placeholder="Mensagem de berçário ou placa de veículo..."
      />
      <div className="flex items-center gap-2">
        <span className="text-caption text-muted-foreground">Duração:</span>
        {ALERT_DURATION_OPTIONS.map(seconds => (
          <Button
            key={seconds}
            size="sm"
            variant={alertDuration.value === seconds ? 'subtle' : 'secondary'}
            onClick={() => {
              alertDuration.value = seconds;
            }}
          >
            {seconds}s
          </Button>
        ))}
      </div>
      <div className="flex gap-2">
        <Button className="flex-1" onClick={() => void handleSendQuickAlert()}>
          <Bell className="h-4 w-4" />
          <span>Enviar Alerta</span>
        </Button>
        <Button variant="destructive" onClick={() => stageService.dismissAlert(true)}>
          Limpar
        </Button>
      </div>
    </Surface>
  );
}
