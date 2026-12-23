/**
 * @module slices/media/ui/components/PlayerTransportControls
 * @description Barra de controles de transporte (play/pause, stop, navegação, repetição, shuffle e volume).
 */

import { Play, Pause, Square, SkipForward, SkipBack, Volume2, VolumeX, Repeat, Shuffle } from '@ui/components/ui/icons';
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
  onStop: () => void;
  onToggleMute: () => void;
  onVolumeChange: (level: number) => void;
}

function getPlayToggleTitle(isVideoMode: boolean, isPlaying: boolean): string {
  if (isVideoMode) return isPlaying ? 'Pausar vídeo no telão' : 'Reproduzir vídeo no telão';
  return isPlaying ? 'Pausar áudio' : 'Reproduzir áudio';
}

function ModeButtons(
  props: Pick<
    PlayerTransportControlsProps,
    'isVideoMode' | 'videoLoop' | 'repeatMode' | 'shuffle' | 'onToggleVideoLoop' | 'onCycleRepeat' | 'onToggleShuffle'
  >,
) {
  const { isVideoMode, videoLoop, repeatMode, shuffle, onToggleVideoLoop, onCycleRepeat, onToggleShuffle } = props;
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

function VolumeSliderControl(
  props: Pick<PlayerTransportControlsProps, 'volume' | 'isMuted' | 'onToggleMute' | 'onVolumeChange'>,
) {
  const { volume, isMuted, onToggleMute, onVolumeChange } = props;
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
 * Renderiza controles unificados de reprodução, parada e volume para áudio ou vídeo em tela cheia.
 */
export function PlayerTransportControls(props: PlayerTransportControlsProps) {
  const {
    isVideoMode,
    isPlaying,
    hasTrack,
    hasQueue,
    onPrevTrack,
    onNextTrack,
    onTogglePlay,
    onStop,
    onToggleMute,
    onVolumeChange,
  } = props;
  const playTitle = getPlayToggleTitle(isVideoMode, isPlaying);
  const stopTitle = isVideoMode ? 'Parar vídeo no telão' : 'Parar áudio';
  const transportDisabled = !isVideoMode && !hasTrack;

  return (
    <div className="flex items-center justify-between pt-0.5">
      <ModeButtons
        isVideoMode={isVideoMode}
        videoLoop={props.videoLoop}
        repeatMode={props.repeatMode}
        shuffle={props.shuffle}
        onToggleVideoLoop={props.onToggleVideoLoop}
        onCycleRepeat={props.onCycleRepeat}
        onToggleShuffle={props.onToggleShuffle}
      />

      <div className="flex items-center gap-1">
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
          disabled={transportDisabled}
          aria-label={playTitle}
          title={playTitle}
        >
          {isPlaying ? <Pause className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
        </Button>

        <Button
          size="icon-xs"
          variant="ghost"
          data-testid="unified-player-stop"
          onClick={onStop}
          disabled={transportDisabled}
          aria-label={stopTitle}
          title={stopTitle}
        >
          <Square className="h-3 w-3 fill-current" />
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
        volume={props.volume}
        isMuted={props.isMuted}
        onToggleMute={onToggleMute}
        onVolumeChange={onVolumeChange}
      />
    </div>
  );
}
