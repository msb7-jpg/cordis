/**
 * @module slices/media/ui/components/UnifiedMediaPlayerPanel
 * @description Player unificado de Áudio de Fundo e Vídeo em Tela Cheia com waveform estilo Spotify/WhatsApp.
 */

import { useSyncExternalStore } from 'react';
import { useSignal } from '@preact/signals-react';
import { Sliders, Music, Film } from '@ui/components/ui/icons';
import type { ScreenState } from '@lumen/core';
import { Button } from '@ui/components/ui/button';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Surface } from '@ui/components/ui/surface';
import { mediaPlaybackStore } from '../store/media-playback-store';
import { deriveUnifiedPlayerViewModel, formatPlaybackTime } from '../store/media-playback-helpers';
import { WaveformProgressBar } from './WaveformProgressBar';
import { PlayerTransportControls } from './PlayerTransportControls';
import { PlayerEqualizerDrawer } from './PlayerEqualizerDrawer';

/** Propriedades do painel unificado de player de mídia. */
interface UnifiedMediaPlayerPanelProps {
  state: ScreenState;
  className?: string;
}

const NEXT_REPEAT_MODE = { all: 'one', one: 'off', off: 'all' } as const;

function renderPlayerHeader(params: {
  isVideoMode: boolean;
  canSwitchMode: boolean;
  isEqExpanded: boolean;
  onSelectView: (view: 'VIDEO' | 'AUDIO') => void;
  onToggleEq: () => void;
}) {
  const { isVideoMode, canSwitchMode, isEqExpanded, onSelectView, onToggleEq } = params;
  return (
    <Surface tone="canvas-subtle" border="bottom" padding="x-sm" className="flex items-center justify-between">
      <div className="flex min-w-0 items-center gap-1.5">
        {isVideoMode ? (
          <Film className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
        ) : (
          <Music className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
        )}
        <span className="truncate text-caption font-semibold text-foreground-secondary">
          {isVideoMode ? 'Player de Vídeo' : 'Player de Áudio'}
        </span>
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
            <Sliders className="h-3 w-3" />
          </Button>
        )}
      </div>
    </Surface>
  );
}

function toggleAudioMuteState(audioVolume: number, previousAudioVolume: { value: number }) {
  if (audioVolume > 0) {
    previousAudioVolume.value = audioVolume;
    mediaPlaybackStore.setAudioVolume(0);
    return;
  }
  mediaPlaybackStore.setAudioVolume(previousAudioVolume.value || 0.8);
}

function dispatchPlaybackAction(isVideoMode: boolean, videoCommand: () => void, audioCommand: () => void) {
  if (isVideoMode) {
    videoCommand();
    return;
  }
  audioCommand();
}

/**
 * Player unificado de áudio ambiente e vídeo projetado em tela cheia para a coluna direita.
 */
export function UnifiedMediaPlayerPanel({ state, className = '' }: UnifiedMediaPlayerPanelProps) {
  const snapshot = useSyncExternalStore(mediaPlaybackStore.subscribe, mediaPlaybackStore.getSnapshot);
  const isEqExpanded = useSignal(false);
  const previousAudioVolume = useSignal(0.8);
  const manualView = useSignal<'AUTO' | 'AUDIO' | 'VIDEO'>('AUTO');

  const view = deriveUnifiedPlayerViewModel(state, snapshot, manualView.value);
  const videoSource = state.background.source;

  return (
    <Surface
      tone="base-subtle"
      border="all"
      radius="lg"
      overflow="hidden"
      data-testid="unified-media-player"
      className={`flex flex-col select-none ${className}`}
    >
      {renderPlayerHeader({
        isVideoMode: view.isVideoMode,
        canSwitchMode: Boolean(view.isVideoProjected && snapshot.currentTrack),
        isEqExpanded: isEqExpanded.value,
        onSelectView: nextView => {
          manualView.value = nextView;
        },
        onToggleEq: () => {
          isEqExpanded.value = !isEqExpanded.value;
        },
      })}

      <div className="flex flex-col gap-2 p-2.5">
        <div className="min-w-0">
          <div className="truncate text-xs font-medium text-foreground">{view.title}</div>
          <div className="truncate text-2xs text-muted-foreground">{view.subtitle}</div>
        </div>

        <div className="flex flex-col gap-1">
          <WaveformProgressBar
            sourceUrl={view.sourceUrl}
            currentTime={view.currentTime}
            duration={view.duration}
            isPlaying={view.isPlaying}
            accentColor={view.accentColor}
            getFrequencyData={view.isVideoMode ? undefined : mediaPlaybackStore.getFrequencyData}
            onDurationDecoded={view.isVideoMode ? undefined : mediaPlaybackStore.applyDecodedAudioDuration}
            disabled={!view.isVideoMode && !snapshot.currentTrack}
            onSeek={seconds =>
              dispatchPlaybackAction(
                view.isVideoMode,
                () => mediaPlaybackStore.sendVideoCommand('seek', { source: videoSource, time: seconds }),
                () => mediaPlaybackStore.seekAudioTo(seconds),
              )
            }
          />
          <div className="flex justify-between font-mono text-2xs tabular-nums text-muted-foreground">
            <span>{formatPlaybackTime(view.currentTime)}</span>
            <span>{formatPlaybackTime(view.duration)}</span>
          </div>
        </div>

        <PlayerTransportControls
          isVideoMode={view.isVideoMode}
          isPlaying={view.isPlaying}
          hasTrack={Boolean(snapshot.currentTrack)}
          hasQueue={snapshot.audioQueue.length > 0}
          videoLoop={view.videoLoop}
          repeatMode={snapshot.repeatMode}
          shuffle={snapshot.shuffle}
          volume={view.volume}
          isMuted={view.isMuted}
          onToggleVideoLoop={() =>
            mediaPlaybackStore.sendVideoCommand('setLoop', { source: videoSource, loop: !view.videoLoop })
          }
          onCycleRepeat={() => mediaPlaybackStore.setRepeatMode(NEXT_REPEAT_MODE[snapshot.repeatMode])}
          onToggleShuffle={mediaPlaybackStore.toggleShuffle}
          onPrevTrack={mediaPlaybackStore.prevAudioTrack}
          onNextTrack={mediaPlaybackStore.nextAudioTrack}
          onTogglePlay={() =>
            dispatchPlaybackAction(
              view.isVideoMode,
              () => mediaPlaybackStore.sendVideoCommand(view.isPlaying ? 'pause' : 'play', { source: videoSource }),
              () => {
                void mediaPlaybackStore.toggleAudioPlay();
              },
            )
          }
          onToggleMute={() =>
            dispatchPlaybackAction(
              view.isVideoMode,
              () => mediaPlaybackStore.sendVideoCommand('setMuted', { source: videoSource, muted: !view.isMuted }),
              () => toggleAudioMuteState(snapshot.audioVolume, previousAudioVolume),
            )
          }
          onVolumeChange={nextLevel =>
            dispatchPlaybackAction(
              view.isVideoMode,
              () => mediaPlaybackStore.sendVideoCommand('setVolume', { source: videoSource, volume: nextLevel }),
              () => mediaPlaybackStore.setAudioVolume(nextLevel),
            )
          }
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
