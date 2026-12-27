/**
 * @module slices/media/ui/components/UnifiedMediaPlayerPanel
 * @description Player unificado de Áudio de Fundo e Vídeo em Tela Cheia com barra de progresso linear.
 */

import { useSyncExternalStore } from 'react';
import { useSignal } from '@preact/signals-react';
import { Sliders } from '@ui/components/ui/icons';
import type { ScreenState } from '@cordis/core';
import { Button } from '@ui/components/ui/button';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Slider } from '@ui/components/ui/slider';
import { Surface } from '@ui/components/ui/surface';
import { mediaPlaybackStore } from '../store/media-playback-store';
import { formatPlaybackTime } from '../store/media-playback-helpers';
import { PlayerTransportControls } from './PlayerTransportControls';
import { PlayerEqualizerDrawer } from './PlayerEqualizerDrawer';
import { UnifiedPlayerEmptyState } from './UnifiedPlayerEmptyState';
import { createTransportHandlers, resolvePlayerView } from './unified-player-helpers';

/** Propriedades do painel unificado de player de mídia. */
interface UnifiedMediaPlayerPanelProps {
  state: ScreenState;
  className?: string;
}

function renderTrackTopRow(params: {
  title: string;
  subtitle: string;
  isVideoMode: boolean;
  canSwitchMode: boolean;
  isEqExpanded: boolean;
  onSelectView: (view: 'VIDEO' | 'AUDIO') => void;
  onToggleEq: () => void;
}) {
  const { title, subtitle, isVideoMode, canSwitchMode, isEqExpanded, onSelectView, onToggleEq } = params;
  return (
    <div className="flex min-w-0 items-center justify-between gap-2">
      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-semibold text-foreground">{title}</div>
        <div className="truncate text-2xs text-muted-foreground">{subtitle}</div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {canSwitchMode && (
          <SegmentedControl>
            <SegmentedControlItem active={isVideoMode} onClick={() => onSelectView('VIDEO')}>
              Vídeo
            </SegmentedControlItem>
            <SegmentedControlItem active={!isVideoMode} onClick={() => onSelectView('AUDIO')}>
              Áudio
            </SegmentedControlItem>
          </SegmentedControl>
        )}
        {!isVideoMode && (
          <Button
            size="icon-xs"
            variant={isEqExpanded ? 'subtle' : 'ghost'}
            onClick={onToggleEq}
            aria-label="Equalizador de 3 Bandas"
            title="Equalizador de 3 Bandas (Graves, Médios e Agudos)"
          >
            <Sliders className="h-3.5 w-3.5 shrink-0" />
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * Player unificado de áudio ambiente e vídeo projetado em tela cheia para a coluna direita.
 */
export function UnifiedMediaPlayerPanel({ state, className = '' }: UnifiedMediaPlayerPanelProps) {
  const snapshot = useSyncExternalStore(mediaPlaybackStore.subscribe, mediaPlaybackStore.getSnapshot);
  const isEqExpanded = useSignal(false);
  const previousAudioVolume = useSignal(0.8);
  const manualViewOverride = useSignal<{ key: string; view: 'AUDIO' | 'VIDEO' } | null>(null);

  const videoSource = state.background.source;
  const { view, activeMediaKey, sliderKey, isSeekDisabled } = resolvePlayerView(
    state,
    snapshot,
    manualViewOverride.value,
  );
  const handlers = createTransportHandlers(
    view,
    videoSource,
    snapshot.audioVolume,
    snapshot.repeatMode,
    previousAudioVolume,
  );

  return (
    <Surface
      tone="base-subtle"
      border="all"
      radius="lg"
      overflow="hidden"
      data-testid="unified-media-player"
      className={`flex flex-col select-none ${className}`}
    >
      <div className="flex min-w-0 flex-col gap-2.5 p-3">
        {renderTrackTopRow({
          title: view.title,
          subtitle: view.subtitle,
          isVideoMode: view.isVideoMode,
          canSwitchMode: Boolean(view.isVideoProjected && snapshot.currentTrack),
          isEqExpanded: isEqExpanded.value,
          onSelectView: nextView => {
            manualViewOverride.value = { key: activeMediaKey, view: nextView };
          },
          onToggleEq: () => {
            isEqExpanded.value = !isEqExpanded.value;
          },
        })}

        {!view.isVideoMode && !snapshot.currentTrack ? (
          <UnifiedPlayerEmptyState />
        ) : (
          <div className="flex min-w-0 flex-col gap-1.5 pt-1">
            <Slider
              key={sliderKey}
              min={0}
              max={Math.max(view.duration, 0.1)}
              step={0.1}
              value={[Math.min(view.currentTime, view.duration || 0)]}
              disabled={isSeekDisabled}
              aria-label={view.isVideoMode ? 'Progresso do vídeo' : 'Progresso do áudio'}
              data-testid="unified-player-progress"
              onValueChange={([nextTime]) => {
                if (nextTime !== undefined) handlers.onSeek(nextTime);
              }}
            />
            <div className="flex min-w-0 justify-between font-mono text-2xs tabular-nums text-muted-foreground">
              <span>{formatPlaybackTime(view.currentTime)}</span>
              <span>{formatPlaybackTime(view.duration)}</span>
            </div>
          </div>
        )}

        <PlayerTransportControls
          state={{
            isVideoMode: view.isVideoMode,
            isPlaying: view.isPlaying,
            hasTrack: Boolean(snapshot.currentTrack),
            hasQueue: snapshot.audioQueue.length > 0,
            videoLoop: view.videoLoop,
            repeatMode: snapshot.repeatMode,
            shuffle: snapshot.shuffle,
            volume: view.volume,
            isMuted: view.isMuted,
          }}
          actions={{
            onToggleVideoLoop: handlers.onToggleVideoLoop,
            onCycleRepeat: handlers.onCycleRepeat,
            onToggleShuffle: mediaPlaybackStore.toggleShuffle,
            onPrevTrack: mediaPlaybackStore.prevAudioTrack,
            onNextTrack: mediaPlaybackStore.nextAudioTrack,
            onTogglePlay: handlers.onTogglePlay,
            onStop: handlers.onStop,
            onToggleMute: handlers.onToggleMute,
            onVolumeChange: handlers.onVolumeChange,
          }}
        />
      </div>

      {!view.isVideoMode && (
        <PlayerEqualizerDrawer
          isEqExpanded={isEqExpanded.value}
          equalizer={snapshot.equalizer}
          audioQueue={snapshot.audioQueue}
          currentTrackId={snapshot.currentTrack?.id ?? null}
          onUpdateEqualizer={mediaPlaybackStore.updateEqualizer}
          onResetEqualizer={mediaPlaybackStore.resetEqualizer}
          onSelectTrack={track => mediaPlaybackStore.selectAudioTrack(track, true)}
        />
      )}
    </Surface>
  );
}
