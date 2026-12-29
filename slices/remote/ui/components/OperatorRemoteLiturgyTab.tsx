/**
 * @module slices/remote/ui/components/OperatorRemoteLiturgyTab
 * @description Aba de roteiro litúrgico do console remoto móvel com botões icon-only stateful, indicador ao vivo e controle de cronômetro.
 */

import { useSignal } from '@preact/signals-react';
import { Pause, Play, Radio, RotateCcw, Tv } from '@ui/components/ui/icons';
import type { ActionCommand, ScreenState } from '@cordis/core';
import { Card } from '@ui/components/ui/card';
import { LiveIndicator } from '@ui/components/ui/live-indicator';
import { StatefulButton, type StatefulButtonStatus } from '@ui/components/ui/stateful-button';
import type { LiturgyFile, LiturgyItem } from '@slices/liturgy/contracts/liturgy-schema';
import { resolveLiveLiturgyItemId } from '@slices/liturgy/ui/utils/liturgy-live-matcher';
import { FrozenIndicatorIcon } from '@slices/navigation/ui/components/FrozenIndicatorIcon';
import { isFrozenLiturgyItem, useFrozenSnapshot } from '@slices/navigation/ui/store/frozen-snapshot-store';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import {
  canProjectRemoteLiturgyItem,
  pauseCountdown,
  projectCountdownItem,
  projectRemoteLiturgyItem,
  resumeCountdownItem,
} from './remote-liturgy-projector';

/**
 * Propriedades da aba de roteiro litúrgico móvel.
 */
interface OperatorRemoteLiturgyTabProps {
  liturgy?: LiturgyFile;
  state?: ScreenState;
  stageState?: LiveStageState;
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

function getLiturgySubtitle(item: LiturgyItem, supported: boolean): string {
  if (item.type === 'COUNTDOWN') {
    return `${Math.round((item.targetDurationSeconds || 300) / 60)} min cronometrados`;
  }
  return `${LITURGY_TYPE_LABELS[item.type]}${!supported ? ' · projete pela cabine' : ''}`;
}

function RemoteCountdownControls({
  item,
  isRunning,
  onError,
  onTrackItem,
}: {
  item: Extract<LiturgyItem, { type: 'COUNTDOWN' }>;
  isRunning: boolean;
  onError: (message: string) => void;
  onTrackItem: () => void;
}) {
  const runAction = async (action: () => Promise<boolean>, errorLabel: string) => {
    onTrackItem();
    try {
      await action();
    } catch {
      onError(errorLabel);
      throw new Error(errorLabel);
    }
  };

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <StatefulButton
        size="icon-sm"
        variant={isRunning ? 'warning' : 'positive'}
        aria-label={isRunning ? `Pausar ${item.title}` : `Retomar ${item.title}`}
        title={isRunning ? 'Pausar' : 'Retomar'}
        onClick={() =>
          runAction(
            () => (isRunning ? pauseCountdown() : resumeCountdownItem(item)),
            `Erro ao ${isRunning ? 'pausar' : 'retomar'} "${item.title}".`,
          )
        }
      >
        {isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
      </StatefulButton>
      <StatefulButton
        size="icon-sm"
        variant="secondary"
        aria-label={`Reiniciar ${item.title}`}
        title="Reiniciar"
        onClick={() => runAction(() => projectCountdownItem(item), `Erro ao reiniciar "${item.title}".`)}
      >
        <RotateCcw className="h-3.5 w-3.5" />
      </StatefulButton>
    </div>
  );
}

/**
 * Renderiza a lista de itens do roteiro com estado ao vivo sincronizado e ações de cronômetro no remoto móvel.
 */
export function OperatorRemoteLiturgyTab({ liturgy, state, stageState, dispatch }: OperatorRemoteLiturgyTabProps) {
  const feedbackError = useSignal<string | null>(null);
  const lastProjectedItemId = useSignal<string | null>(null);
  const pendingItemId = useSignal<string | null>(null);
  const errorItemId = useSignal<string | null>(null);
  const frozenSnapshot = useFrozenSnapshot();
  const items = liturgy?.items ?? [];
  const liveLiturgyItemId = state ? resolveLiveLiturgyItemId(state, items, lastProjectedItemId.value) : null;
  const activeTimer = stageState?.timer;

  const resolveButtonStatus = (itemId: string): StatefulButtonStatus => {
    if (pendingItemId.value === itemId) return 'pending';
    if (errorItemId.value === itemId) return 'error';
    return 'idle';
  };

  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-semibold text-muted-foreground">
        Itens do Roteiro ({liturgy?.title || 'Culto Ativo'})
      </span>
      {feedbackError.value && <span className="text-xs text-destructive-foreground">{feedbackError.value}</span>}
      {items.map(item => {
        const supported = canProjectRemoteLiturgyItem(item);
        const isLive = item.id === liveLiturgyItemId;
        const isFrozenItem = isFrozenLiturgyItem(frozenSnapshot, item);
        const isMatchingTimer =
          item.type === 'COUNTDOWN' && Boolean(activeTimer?.startedAt && activeTimer.label === item.title);
        const showTimerControls =
          item.type === 'COUNTDOWN' &&
          isMatchingTimer &&
          (isLive || !lastProjectedItemId.value || lastProjectedItemId.value === item.id);

        return (
          <Card
            key={item.id}
            variant={isLive ? 'positive' : 'default'}
            padding="sm"
            gap="sm"
            className="flex items-center justify-between"
          >
            <div className="flex min-w-0 flex-col">
              <span className="flex items-center gap-1.5 truncate text-sm font-semibold text-foreground-strong">
                {isLive && <LiveIndicator variant="dot" />}
                <span className="truncate">{item.title}</span>
                {isFrozenItem && <FrozenIndicatorIcon className="h-3.5 w-3.5" />}
              </span>
              <span className="text-caption text-muted-foreground">{getLiturgySubtitle(item, supported)}</span>
            </div>
            {showTimerControls ? (
              <RemoteCountdownControls
                item={item}
                isRunning={Boolean(activeTimer?.isRunning)}
                onTrackItem={() => {
                  lastProjectedItemId.value = item.id;
                  feedbackError.value = null;
                }}
                onError={msg => {
                  feedbackError.value = msg;
                }}
              />
            ) : (
              <StatefulButton
                size="icon-sm"
                variant={isLive ? 'positive' : 'default'}
                status={resolveButtonStatus(item.id)}
                disabled={!supported}
                aria-label={isLive ? `No ar: ${item.title}` : `Projetar ${item.title}`}
                title={isLive ? 'No ar (toque para reiniciar)' : 'Projetar'}
                onClick={async () => {
                  feedbackError.value = null;
                  errorItemId.value = null;
                  lastProjectedItemId.value = item.id;
                  pendingItemId.value = item.id;
                  try {
                    const projected = await projectRemoteLiturgyItem(item, dispatch);
                    if (!projected) {
                      errorItemId.value = item.id;
                      feedbackError.value = `Não foi possível projetar "${item.title}".`;
                    }
                  } catch {
                    errorItemId.value = item.id;
                    feedbackError.value = `Erro ao carregar "${item.title}".`;
                  } finally {
                    if (pendingItemId.value === item.id) pendingItemId.value = null;
                  }
                }}
              >
                {isLive ? <Radio className="h-3.5 w-3.5" /> : <Tv className="h-3.5 w-3.5" />}
              </StatefulButton>
            )}
          </Card>
        );
      })}
    </div>
  );
}
