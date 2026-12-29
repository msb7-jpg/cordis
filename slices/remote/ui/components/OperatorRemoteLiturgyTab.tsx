/**
 * @module slices/remote/ui/components/OperatorRemoteLiturgyTab
 * @description Aba de roteiro litúrgico do console remoto móvel com transições suaves, indicador ao vivo sem layout shift e controle de cronômetro.
 */

import { useSignal } from '@preact/signals-react';
import { Pause, Play, Radio, RotateCcw, Tv } from '@ui/components/ui/icons';
import type { ActionCommand, ScreenState } from '@cordis/core';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { LiveIndicator } from '@ui/components/ui/live-indicator';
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
  const runAction = (action: () => Promise<boolean>, errorLabel: string) => {
    onTrackItem();
    void action().catch(() => {
      onError(errorLabel);
    });
  };

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <Button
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
      </Button>
      <Button
        size="icon-sm"
        variant="secondary"
        aria-label={`Reiniciar ${item.title}`}
        title="Reiniciar"
        onClick={() => runAction(() => projectCountdownItem(item), `Erro ao reiniciar "${item.title}".`)}
      >
        <RotateCcw className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

/**
 * Renderiza a lista de itens do roteiro com transições suaves (sem layout shift nem flashes de spinner).
 */
export function OperatorRemoteLiturgyTab({ liturgy, state, stageState, dispatch }: OperatorRemoteLiturgyTabProps) {
  const feedbackError = useSignal<string | null>(null);
  const lastProjectedItemId = useSignal<string | null>(null);
  const frozenSnapshot = useFrozenSnapshot();
  const items = liturgy?.items ?? [];
  const liveLiturgyItemId = state ? resolveLiveLiturgyItemId(state, items, lastProjectedItemId.value) : null;
  const activeTimer = stageState?.timer;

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
        const isLiveCountdown =
          item.type === 'COUNTDOWN' && isLive && Boolean(activeTimer?.startedAt && activeTimer.label === item.title);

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
                <span className="truncate">{item.title}</span>
                {isFrozenItem && <FrozenIndicatorIcon className="h-3.5 w-3.5 shrink-0" />}
              </span>
              <span className="flex items-center gap-1.5 text-caption text-muted-foreground">
                <span>{getLiturgySubtitle(item, supported)}</span>
                {isLive && <LiveIndicator variant="dot" />}
              </span>
            </div>
            {isLiveCountdown ? (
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
              <Button
                size="icon-sm"
                variant={isLive ? 'positive' : 'secondary'}
                disabled={!supported}
                aria-label={isLive ? `No ar: ${item.title}` : `Projetar ${item.title}`}
                title={isLive ? 'No ar (toque para reiniciar)' : 'Projetar'}
                onClick={() => {
                  feedbackError.value = null;
                  lastProjectedItemId.value = item.id;
                  void projectRemoteLiturgyItem(item, dispatch)
                    .then(projected => {
                      if (!projected) feedbackError.value = `Não foi possível projetar "${item.title}".`;
                    })
                    .catch(() => {
                      feedbackError.value = `Erro ao carregar "${item.title}".`;
                    });
                }}
              >
                {isLive ? <Radio className="h-3.5 w-3.5" /> : <Tv className="h-3.5 w-3.5" />}
              </Button>
            )}
          </Card>
        );
      })}
    </div>
  );
}
