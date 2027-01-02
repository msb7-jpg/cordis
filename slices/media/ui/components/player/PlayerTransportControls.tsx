/**
 * @module slices/media/ui/components/PlayerTransportControls
 * @description Barra de controles de transporte (play/pause, stop, navegação, repetição, shuffle e volume).
 */

import { Play, Pause, Square, SkipForward, SkipBack, Volume2, VolumeX, Repeat, Shuffle } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Slider } from '@ui/components/ui/slider';
import type { PlayerTransportState, PlayerTransportActions } from '../../types/player-transport-types';

/** Propriedades da barra de controles de transporte do player unificado. */
interface PlayerTransportControlsProps {
  state: PlayerTransportState;
  actions: PlayerTransportActions;
}

function getPlayToggleTitle(isVideoMode: boolean, isPlaying: boolean): string {
  if (isVideoMode) return isPlaying ? 'Pausar vídeo no telão' : 'Reproduzir vídeo no telão';
  return isPlaying ? 'Pausar áudio' : 'Reproduzir áudio';
}

function ModeButtons({
  state,
  actions,
}: {
  state: Pick<PlayerTransportState, 'isVideoMode' | 'videoLoop' | 'repeatMode' | 'shuffle'>;
  actions: Pick<PlayerTransportActions, 'onToggleVideoLoop' | 'onCycleRepeat' | 'onToggleShuffle'>;
}) {
  const { isVideoMode, videoLoop, repeatMode, shuffle } = state;
  const { onToggleVideoLoop, onCycleRepeat, onToggleShuffle } = actions;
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
    <div className="flex shrink-0 items-center gap-0.5">
      <Button
        size="icon-xs"
        variant={repeatMode !== 'off' ? 'subtle' : 'ghost'}
        onClick={onCycleRepeat}
        aria-label={`Modo de repetição: ${repeatMode}`}
        title={`Modo de repetição: ${repeatMode}`}
        className="shrink-0"
      >
        <Repeat className="h-3 w-3 shrink-0" />
      </Button>
      <Button
        size="icon-xs"
        variant={shuffle ? 'subtle' : 'ghost'}
        onClick={onToggleShuffle}
        aria-label={`Ordem aleatória: ${shuffle ? 'Ativa' : 'Desativada'}`}
        title={`Ordem aleatória: ${shuffle ? 'Ativa' : 'Desativada'}`}
        className="shrink-0"
      >
        <Shuffle className="h-3 w-3 shrink-0" />
      </Button>
    </div>
  );
}

function VolumeSliderControl({
  state,
  actions,
}: {
  state: Pick<PlayerTransportState, 'volume' | 'isMuted'>;
  actions: Pick<PlayerTransportActions, 'onToggleMute' | 'onVolumeChange'>;
}) {
  const { volume, isMuted } = state;
  const { onToggleMute, onVolumeChange } = actions;
  return (
    <div className="flex min-w-0 flex-1 max-w-24 items-center justify-end gap-1">
      <Button
        size="icon-xs"
        variant="ghost"
        onClick={onToggleMute}
        aria-label="Silenciar / Restaurar som"
        title="Silenciar / Restaurar som"
        className="shrink-0"
      >
        {isMuted || volume === 0 ? (
          <VolumeX className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <Volume2 className="h-3.5 w-3.5 shrink-0" />
        )}
      </Button>
      <Slider
        size="sm"
        min={0}
        max={1}
        step={0.01}
        value={[isMuted ? 0 : volume]}
        aria-label="Volume"
        onValueChange={([nextVolume]) => {
          if (nextVolume !== undefined) onVolumeChange(nextVolume);
        }}
        className="hidden min-w-10 flex-1 max-w-16 xl:flex"
      />
    </div>
  );
}

/**
 * Renderiza controles unificados de reprodução, parada e volume para áudio ou vídeo em tela cheia.
 */
export function PlayerTransportControls(props: PlayerTransportControlsProps) {
  const { state, actions } = props;
  const { isVideoMode, isPlaying, hasTrack, hasQueue } = state;
  const { onPrevTrack, onNextTrack, onTogglePlay, onStop } = actions;
  const playTitle = getPlayToggleTitle(isVideoMode, isPlaying);
  const stopTitle = isVideoMode ? 'Parar vídeo no telão' : 'Parar áudio';
  const transportDisabled = !isVideoMode && !hasTrack;

  return (
    <div className="flex min-w-0 items-center justify-between gap-1 pt-0.5">
      <ModeButtons state={state} actions={actions} />

      <div className="flex shrink-0 items-center gap-0.5">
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

      <VolumeSliderControl state={state} actions={actions} />
    </div>
  );
}
