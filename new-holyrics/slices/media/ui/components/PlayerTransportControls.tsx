/**
 * @module slices/media/ui/components/PlayerTransportControls
 * @description Barra de controles de transporte (play/pause, navegação, repetição, shuffle e volume) do player unificado.
 */

import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, Repeat, Shuffle } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Slider } from '@ui/components/ui/slider';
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
      <Button
        size="icon-xs"
        variant={videoLoop ? 'positive' : 'ghost'}
        onClick={onToggleVideoLoop}
        aria-label={videoLoop ? 'Repetição contínua ativa' : 'Ativar repetição do vídeo'}
        title={videoLoop ? 'Repetição contínua ativa' : 'Ativar repetição do vídeo'}
      >
        <Repeat className="h-3.5 w-3.5" />
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-0.5">
      <Button
        size="icon-xs"
        variant={repeatMode !== 'off' ? 'subtle' : 'ghost'}
        onClick={onCycleRepeat}
        aria-label={`Modo de repetição: ${repeatMode}`}
        title={`Modo de repetição: ${repeatMode}`}
      >
        <Repeat className="h-3 w-3" />
      </Button>
      <Button
        size="icon-xs"
        variant={shuffle ? 'subtle' : 'ghost'}
        onClick={onToggleShuffle}
        aria-label={`Ordem aleatória: ${shuffle ? 'Ativa' : 'Desativada'}`}
        title={`Ordem aleatória: ${shuffle ? 'Ativa' : 'Desativada'}`}
      >
        <Shuffle className="h-3 w-3" />
      </Button>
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
      <Button
        size="icon-xs"
        variant="ghost"
        onClick={onToggleMute}
        aria-label="Silenciar / Restaurar som"
        title="Silenciar / Restaurar som"
      >
        {isMuted || volume === 0 ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
      </Button>
      <Slider
        size="sm"
        min={0}
        max={1}
        step={0.01}
        value={isMuted ? 0 : volume}
        aria-label="Volume"
        onChange={event => onVolumeChange(parseFloat(event.target.value))}
        className="w-14"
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
          <Button
            size="icon-xs"
            variant="ghost"
            onClick={onPrevTrack}
            disabled={!hasQueue}
            aria-label="Faixa anterior"
            title="Faixa anterior"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </Button>
        )}

        <Button
          size="icon-sm"
          variant={isVideoMode ? 'positive' : 'accent'}
          data-testid="unified-player-play-toggle"
          onClick={onTogglePlay}
          disabled={!isVideoMode && !hasTrack}
          aria-label={getPlayToggleTitle(isVideoMode, isPlaying)}
          title={getPlayToggleTitle(isVideoMode, isPlaying)}
        >
          {isPlaying ? <Pause className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
        </Button>

        {!isVideoMode && (
          <Button
            size="icon-xs"
            variant="ghost"
            onClick={onNextTrack}
            disabled={!hasQueue}
            aria-label="Próxima faixa"
            title="Próxima faixa"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </Button>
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
