/**
 * @module slices/remote/ui/components/OperatorRemoteLiturgyTab
 * @description Aba de roteiro litúrgico do console remoto móvel com transições suaves, indicador ao vivo sem layout shift e controle de cronômetro.
 */

import { useSignal } from '@preact/signals-react';
import {
  BookOpen,
  Clock,
  FileText,
  Film,
  Music,
  Pause,
  Play,
  Presentation,
  Radio,
  RotateCcw,
  Tv,
} from '@ui/components/ui/icons';
import type { ActionCommand, ScreenState } from '@cordis/core';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { LiveIndicator } from '@ui/components/ui/live-indicator';
import type { LiturgyFile, LiturgyItem } from '@slices/liturgy/contracts/liturgy-schema';
import {
  resolveItemNaturalKey,
  resolveLiveLiturgyItemId,
  resolveLiveNaturalKey,
} from '@slices/liturgy/ui/utils/liturgy-live-matcher';
import { FrozenIndicatorIcon } from '@slices/navigation/ui/components/live-strip/FrozenIndicatorIcon';
import { isFrozenLiturgyItem, useFrozenSnapshot } from '@slices/navigation/ui/store/frozen-snapshot-store';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import {
  canProjectRemoteLiturgyItem,
  pauseCountdown,
  projectCountdownItem,
  projectRemoteLiturgyItem,
  resumeCountdownItem,
} from '../../utils/remote-liturgy-projector';

/**
 * Propriedades da aba de roteiro litúrgico móvel.
 */
interface OperatorRemoteLiturgyTabProps {
  liturgy?: LiturgyFile;
  state?: ScreenState;
  stageState?: LiveStageState;
  dispatch: (command: ActionCommand) => void;
}

const LITURGY_TYPE_META: Record<LiturgyItem['type'], { label: string; icon: typeof Music }> = {
  SONG: { label: 'Música', icon: Music },
  BIBLE: { label: 'Bíblia', icon: BookOpen },
  PPTX: { label: 'Apresentação', icon: Presentation },
  TEXT: { label: 'Texto', icon: FileText },
  MEDIA: { label: 'Mídia', icon: Film },
  COUNTDOWN: { label: 'Cronômetro', icon: Clock },
};

type CountdownProps = {
  item: Extract<LiturgyItem, { type: 'COUNTDOWN' }>;
  isRunning: boolean;
  onError: (msg: string) => void;
  onTrackItem: () => void;
};
function RemoteCountdownControls({ item, isRunning, onError, onTrackItem }: CountdownProps) {
  const runAction = (action: () => Promise<boolean>, errorLabel: string) => {
    onTrackItem();
    void action().catch(() => onError(errorLabel));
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

function resolveRemoteTypeLabel(item: LiturgyItem): string {
  const typeMeta = LITURGY_TYPE_META[item.type];
  return item.type === 'COUNTDOWN'
    ? `${Math.round((item.targetDurationSeconds || 300) / 60)} min cronometrados`
    : typeMeta.label;
}

type ProjectBtnProps = { item: LiturgyItem; isLive: boolean; supported: boolean; onProject: () => void };
function RemoteLiturgyProjectButton({ item, isLive, supported, onProject }: ProjectBtnProps) {
  const title = isLive ? 'No ar (toque para reiniciar)' : supported ? 'Projetar' : 'Projete pela cabine';
  return (
    <Button
      size="icon-sm"
      variant={isLive ? 'positive' : 'secondary'}
      disabled={!supported}
      aria-label={isLive ? `No ar: ${item.title}` : `Projetar ${item.title}`}
      title={title}
      onClick={onProject}
    >
      {isLive ? <Radio className="h-3.5 w-3.5" /> : <Tv className="h-3.5 w-3.5" />}
    </Button>
  );
}

/**
 * Renderiza a lista de itens do roteiro com transições suaves (sem layout shift nem flashes de spinner).
 */
export function OperatorRemoteLiturgyTab({ liturgy, state, stageState, dispatch }: OperatorRemoteLiturgyTabProps) {
  const feedbackError = useSignal<string | null>(null);
  const preferredByKey = useSignal<Record<string, string>>({});
  const frozenSnapshot = useFrozenSnapshot();
  const items = liturgy?.items ?? [];
  const activeNaturalKey = state ? resolveLiveNaturalKey(state) : null;
  const preferredItemId = activeNaturalKey ? (preferredByKey.value[activeNaturalKey] ?? null) : null;
  const liveLiturgyItemId = state ? resolveLiveLiturgyItemId(state, items, preferredItemId) : null;
  const activeTimer = stageState?.timer;

  const rememberPreferredItem = (item: LiturgyItem) => {
    const key = resolveItemNaturalKey(item);
    preferredByKey.value = { ...preferredByKey.value, [key]: item.id };
  };
  const handleProject = (item: LiturgyItem) => {
    feedbackError.value = null;
    rememberPreferredItem(item);
    void projectRemoteLiturgyItem(item, dispatch)
      .then(projected => (!projected ? (feedbackError.value = `Não foi possível projetar "${item.title}".`) : null))
      .catch(() => (feedbackError.value = `Erro ao carregar "${item.title}".`));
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
        const isLiveCountdown =
          item.type === 'COUNTDOWN' && isLive && Boolean(activeTimer?.startedAt && activeTimer.label === item.title);
        const TypeIcon = LITURGY_TYPE_META[item.type].icon;

        return (
          <Card
            key={item.id}
            variant={isLive ? 'positive' : 'default'}
            padding="sm"
            gap="sm"
            className="flex items-center justify-between"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <TypeIcon
                aria-label={resolveRemoteTypeLabel(item)}
                className={isLive ? 'h-4 w-4 shrink-0 text-live-foreground' : 'h-4 w-4 shrink-0 text-muted-foreground'}
                strokeWidth={1.75}
              />
              <span
                className={
                  isLive
                    ? 'truncate text-sm font-medium text-foreground-strong'
                    : 'truncate text-sm font-normal text-foreground-soft'
                }
              >
                {item.title}
              </span>
              {isFrozenItem && <FrozenIndicatorIcon className="h-3.5 w-3.5 shrink-0" />}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {isLive && <LiveIndicator variant="dot" />}
              {isLiveCountdown ? (
                <RemoteCountdownControls
                  item={item}
                  isRunning={Boolean(activeTimer?.isRunning)}
                  onTrackItem={() => {
                    rememberPreferredItem(item);
                    feedbackError.value = null;
                  }}
                  onError={msg => {
                    feedbackError.value = msg;
                  }}
                />
              ) : (
                <RemoteLiturgyProjectButton
                  item={item}
                  isLive={isLive}
                  supported={supported}
                  onProject={() => handleProject(item)}
                />
              )}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
