/**
 * @module slices/media/ui/components/PlayerTransportControls
 * @description Barra de controles de transporte (play/pause, navegação, repetição, shuffle e volume) do player unificado.
 */

import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, Repeat, Shuffle } from 'lucide-react';
import type { RepeatMode } from '../../contracts/media-contracts';

/** Propriedades da barra de controles de transporte do player unificado. */
interface PlayerTransportControlsProps {
  isVideoMode: boolean;
  isPlaying: boolean;
  hasTrack: boolean;
  hasQueue: boolean;
  videoLoop: boolean;
  repeatMode: RepeatMode;
  shuffle: boolean;
  volume: number;
  isMuted: boolean;
  onToggleVideoLoop: () => void;
  onCycleRepeat: () => void;
  onToggleShuffle: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onTogglePlay: () => void;
  onToggleMute: () => void;
  onVolumeChange: (level: number) => void;
}

function getPlayToggleTitle(isVideoMode: boolean, isPlaying: boolean): string {
  if (isVideoMode) return isPlaying ? 'Pausar vídeo no telão' : 'Reproduzir vídeo no telão';
  return isPlaying ? 'Pausar áudio' : 'Reproduzir áudio';
}

function ModeButtons({
  isVideoMode,
  videoLoop,
  repeatMode,
  shuffle,
  onToggleVideoLoop,
  onCycleRepeat,
  onToggleShuffle,
}: Pick<
  PlayerTransportControlsProps,
  'isVideoMode' | 'videoLoop' | 'repeatMode' | 'shuffle' | 'onToggleVideoLoop' | 'onCycleRepeat' | 'onToggleShuffle'
>) {
  if (isVideoMode) {
    return (
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onToggleVideoLoop}
          className={`rounded p-1 text-[11px] transition ${
            videoLoop ? 'text-emerald-400 bg-emerald-500/10' : 'text-zinc-500 hover:text-zinc-300'
          }`}
          title={videoLoop ? 'Repetição contínua ativa' : 'Ativar repetição do vídeo'}
        >
          <Repeat className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-0.5">
      <button
        type="button"
        onClick={onCycleRepeat}
        className={`rounded p-1 text-[11px] transition ${
          repeatMode !== 'off' ? 'text-sky-400' : 'text-zinc-500 hover:text-zinc-300'
        }`}
        title={`Modo de repetição: ${repeatMode}`}
      >
        <Repeat className="h-3 w-3" />
      </button>
      <button
        type="button"
        onClick={onToggleShuffle}
        className={`rounded p-1 text-[11px] transition ${
          shuffle ? 'text-sky-400' : 'text-zinc-500 hover:text-zinc-300'
        }`}
        title={`Ordem aleatória: ${shuffle ? 'Ativa' : 'Desativada'}`}
      >
        <Shuffle className="h-3 w-3" />
      </button>
    </div>
  );
}

function VolumeSliderControl({
  volume,
  isMuted,
  onToggleMute,
  onVolumeChange,
}: {
  volume: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onVolumeChange: (level: number) => void;
}) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={onToggleMute}
        className="text-zinc-400 hover:text-zinc-200 transition"
        title="Silenciar / Restaurar som"
      >
        {isMuted || volume === 0 ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
      </button>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={isMuted ? 0 : volume}
        onChange={event => onVolumeChange(parseFloat(event.target.value))}
        className="h-1 w-14 cursor-pointer appearance-none rounded-lg bg-zinc-950 accent-sky-400"
      />
    </div>
  );
}

/**
 * Renderiza controles unificados de reprodução e volume para áudio ou vídeo em tela cheia.
 */
export function PlayerTransportControls({
  isVideoMode,
  isPlaying,
  hasTrack,
  hasQueue,
  videoLoop,
  repeatMode,
  shuffle,
  volume,
  isMuted,
  onToggleVideoLoop,
  onCycleRepeat,
  onToggleShuffle,
  onPrevTrack,
  onNextTrack,
  onTogglePlay,
  onToggleMute,
  onVolumeChange,
}: PlayerTransportControlsProps) {
  const playBgClass = isVideoMode
    ? 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400'
    : 'bg-sky-500 text-zinc-950 hover:bg-sky-400';

  return (
    <div className="flex items-center justify-between pt-0.5">
      <ModeButtons
        isVideoMode={isVideoMode}
        videoLoop={videoLoop}
        repeatMode={repeatMode}
        shuffle={shuffle}
        onToggleVideoLoop={onToggleVideoLoop}
        onCycleRepeat={onCycleRepeat}
        onToggleShuffle={onToggleShuffle}
      />

      <div className="flex items-center gap-1.5">
        {!isVideoMode && (
          <button
            type="button"
            onClick={onPrevTrack}
            disabled={!hasQueue}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-35 transition"
            title="Faixa anterior"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>
        )}

        <button
          type="button"
          data-testid="unified-player-play-toggle"
          onClick={onTogglePlay}
          disabled={!isVideoMode && !hasTrack}
          className={`flex h-7 w-7 items-center justify-center rounded-full shadow disabled:opacity-40 transition ${playBgClass}`}
          title={getPlayToggleTitle(isVideoMode, isPlaying)}
        >
          {isPlaying ? (
            <Pause className="h-3.5 w-3.5 fill-current" />
          ) : (
            <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
          )}
        </button>

        {!isVideoMode && (
          <button
            type="button"
            onClick={onNextTrack}
            disabled={!hasQueue}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-35 transition"
            title="Próxima faixa"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <VolumeSliderControl
        volume={volume}
        isMuted={isMuted}
        onToggleMute={onToggleMute}
        onVolumeChange={onVolumeChange}
      />
    </div>
  );
}
