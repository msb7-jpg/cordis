/**
 * @module slices/media/ui/components/UnifiedMediaPlayerPanel
 * @description Player unificado de Áudio de Fundo e Vídeo em Tela Cheia com waveform estilo Spotify/WhatsApp.
 */

import { useSyncExternalStore } from 'react';
import { useSignal } from '@preact/signals-react';
import { Sliders, Music, Film } from 'lucide-react';
import type { ScreenState } from '@lumen/core';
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
    <div className="flex items-center justify-between border-b border-zinc-800/80 bg-zinc-950/60 px-2.5 py-1.5">
      <div className="flex items-center gap-1.5 min-w-0">
        {isVideoMode ? (
          <Film className="h-3.5 w-3.5 text-emerald-400 shrink-0" strokeWidth={1.75} />
        ) : (
          <Music className="h-3.5 w-3.5 text-zinc-400 shrink-0" strokeWidth={1.75} />
        )}
        <span className="text-[11px] font-semibold text-zinc-200 truncate">
          {isVideoMode ? 'Player de Vídeo' : 'Player de Áudio'}
        </span>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {canSwitchMode && (
          <div className="inline-flex rounded-md border border-zinc-800 bg-zinc-900 p-0.5 text-[10px]">
            <button
              type="button"
              onClick={() => onSelectView('VIDEO')}
              className={`rounded px-1.5 py-0.5 transition ${
                isVideoMode ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Vídeo
            </button>
            <button
              type="button"
              onClick={() => onSelectView('AUDIO')}
              className={`rounded px-1.5 py-0.5 transition ${
                !isVideoMode ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Áudio
            </button>
          </div>
        )}

        {!isVideoMode && (
          <button
            type="button"
            onClick={onToggleEq}
            className={`rounded-md p-1 text-xs transition ${
              isEqExpanded ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200'
            }`}
            title="Equalizador de 3 Bandas (Graves, Médios e Agudos)"
          >
            <Sliders className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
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

  const handleSeek = (seconds: number) =>
    dispatchPlaybackAction(
      view.isVideoMode,
      () => mediaPlaybackStore.sendVideoCommand('seek', { source: videoSource, time: seconds }),
      () => mediaPlaybackStore.seekAudioTo(seconds),
    );

  const handleTogglePlay = () =>
    dispatchPlaybackAction(
      view.isVideoMode,
      () => mediaPlaybackStore.sendVideoCommand(view.isPlaying ? 'pause' : 'play', { source: videoSource }),
      () => {
        void mediaPlaybackStore.toggleAudioPlay();
      },
    );

  const handleToggleMute = () =>
    dispatchPlaybackAction(
      view.isVideoMode,
      () => mediaPlaybackStore.sendVideoCommand('setMuted', { source: videoSource, muted: !view.isMuted }),
      () => toggleAudioMuteState(snapshot.audioVolume, previousAudioVolume),
    );

  const handleVolumeChange = (nextLevel: number) =>
    dispatchPlaybackAction(
      view.isVideoMode,
      () => mediaPlaybackStore.sendVideoCommand('setVolume', { source: videoSource, volume: nextLevel }),
      () => mediaPlaybackStore.setAudioVolume(nextLevel),
    );

  return (
    <div
      data-testid="unified-media-player"
      className={`flex flex-col rounded-lg bg-zinc-900/40 border border-zinc-800/80 text-zinc-200 select-none overflow-hidden ${className}`}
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

      <div className="p-2.5 flex flex-col gap-2">
        <div className="min-w-0">
          <div className="truncate text-xs font-medium text-zinc-100">{view.title}</div>
          <div className="truncate text-[10px] text-zinc-400">{view.subtitle}</div>
        </div>

        <div className="space-y-1">
          <WaveformProgressBar
            sourceUrl={view.sourceUrl}
            currentTime={view.currentTime}
            duration={view.duration}
            isPlaying={view.isPlaying}
            accentColor={view.accentColor}
            getFrequencyData={view.isVideoMode ? undefined : mediaPlaybackStore.getFrequencyData}
            disabled={!view.isVideoMode && !snapshot.currentTrack}
            onSeek={handleSeek}
          />
          <div className="flex justify-between text-[9px] tabular-nums font-mono text-zinc-400">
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
          onTogglePlay={handleTogglePlay}
          onToggleMute={handleToggleMute}
          onVolumeChange={handleVolumeChange}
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
    </div>
  );
}
