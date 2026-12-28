/**
 * @module slices/remote/ui/components/OperatorRemoteSecondaryTabs
 * @description Abas secundárias (Culto, Bíblia Unificada e Alertas) do console web móvel do operador.
 */

import { useSignal } from '@preact/signals-react';
import { Bell } from '@ui/components/ui/icons';
import type { ActionCommand, ScreenState } from '@cordis/core';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { Input } from '@ui/components/ui/input';
import { Surface } from '@ui/components/ui/surface';
import type { LiturgyFile, LiturgyItem } from '@slices/liturgy/contracts/liturgy-schema';
import { useAddLiturgyItemMutation, useCurrentLiturgyQuery } from '@slices/liturgy/ui/queries/liturgy-queries';
import { FrozenIndicatorIcon } from '@slices/navigation/ui/components/FrozenIndicatorIcon';
import { isFrozenLiturgyItem, useFrozenSnapshot } from '@slices/navigation/ui/store/frozen-snapshot-store';
import { stageService } from '@slices/stage/ui/services/stage-service';
import { OperatorRemoteBibleTab } from './OperatorRemoteBibleTab';
import { canProjectRemoteLiturgyItem, projectRemoteLiturgyItem } from './remote-liturgy-projector';

/**
 * Propriedades das abas secundárias do console web móvel do operador.
 */
interface OperatorRemoteSecondaryTabsProps {
  activeTab: 'liturgy' | 'bible' | 'alerts';
  state?: ScreenState;
  dispatch: (command: ActionCommand) => void;
}

const LITURGY_TYPE_LABELS: Record<LiturgyItem['type'], string> = {
  SONG: 'Música',
  BIBLE: 'Bíblia',
  PPTX: 'Apresentação',
  TEXT: 'Texto',
  MEDIA: 'Mídia',
  COUNTDOWN: 'Cronômetro',
};

const ALERT_DURATION_OPTIONS = [10, 15, 30] as const;

function RemoteLiturgyTabPanel({
  liturgy,
  dispatch,
}: {
  liturgy?: LiturgyFile;
  dispatch: (command: ActionCommand) => void;
}) {
  const feedbackError = useSignal<string | null>(null);
  const frozenSnapshot = useFrozenSnapshot();
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-semibold text-muted-foreground">
        Itens do Roteiro ({liturgy?.title || 'Culto Ativo'})
      </span>
      {feedbackError.value && <span className="text-xs text-destructive-foreground">{feedbackError.value}</span>}
      {liturgy?.items.map(item => {
        const supported = canProjectRemoteLiturgyItem(item);
        const isFrozenItem = isFrozenLiturgyItem(frozenSnapshot, item);
        return (
          <Card key={item.id} variant="default" padding="sm" gap="sm" className="flex items-center justify-between">
            <div className="flex min-w-0 flex-col">
              <span className="flex items-center gap-1.5 truncate text-sm font-semibold text-foreground-strong">
                <span className="truncate">{item.title}</span>
                {isFrozenItem && <FrozenIndicatorIcon className="h-3.5 w-3.5" />}
              </span>
              <span className="text-caption text-muted-foreground">
                {LITURGY_TYPE_LABELS[item.type]}
                {!supported ? ' · projete pela cabine' : ''}
              </span>
            </div>
            <Button
              size="sm"
              disabled={!supported}
              onClick={() => {
                feedbackError.value = null;
                void projectRemoteLiturgyItem(item, dispatch)
                  .then(projected => {
                    if (!projected) feedbackError.value = `Não foi possível projetar "${item.title}".`;
                  })
                  .catch(() => {
                    feedbackError.value = `Erro ao carregar "${item.title}".`;
                  });
              }}
            >
              Projetar
            </Button>
          </Card>
        );
      })}
    </div>
  );
}

/**
 * Renderiza o conteúdo das abas de Culto, Bíblia Inteligente e Alertas no console móvel.
 */
export function OperatorRemoteSecondaryTabs({ activeTab, state, dispatch }: OperatorRemoteSecondaryTabsProps) {
  const bibleFeedback = useSignal<string | null>(null);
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
    return <RemoteLiturgyTabPanel liturgy={liturgy} dispatch={dispatch} />;
  }

  if (activeTab === 'bible') {
    return (
      <OperatorRemoteBibleTab
        state={state}
        feedback={bibleFeedback.value}
        dispatch={dispatch}
        onSetFeedback={msg => {
          bibleFeedback.value = msg;
        }}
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
