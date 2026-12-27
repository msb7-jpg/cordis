/**
 * @module slices/media/ui/components/PlayerEqualizerDrawer
 * @description Gaveta do equalizador paramétrico de 3 bandas e lista da fila de áudio do player unificado.
 */

import { RotateCcw } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { CollapsibleRegion } from '@ui/components/ui/motion/presence-primitives';
import { Slider } from '@ui/components/ui/slider';
import { Surface } from '@ui/components/ui/surface';
import type { AudioTrack, EqualizerSettings } from '../../contracts/media-contracts';
import { formatPlaybackTime } from '../store/media-playback-helpers';

/** Propriedades da gaveta de equalizador e fila de áudio. */
interface PlayerEqualizerDrawerProps {
  isEqExpanded: boolean;
  equalizer: EqualizerSettings;
  audioQueue: AudioTrack[];
  currentTrackId: string | null;
  onUpdateEqualizer: (partial: Partial<EqualizerSettings>) => void;
  onResetEqualizer: () => void;
  onSelectTrack: (track: AudioTrack) => void;
}

const BAND_LABELS = { low: 'Graves', mid: 'Médios', high: 'Agudos' } as const;

/**
 * Renderiza o equalizador gráfico de 3 bandas e a fila de reprodução de áudio quando expandidos.
 */
export function PlayerEqualizerDrawer({
  isEqExpanded,
  equalizer,
  audioQueue,
  currentTrackId,
  onUpdateEqualizer,
  onResetEqualizer,
  onSelectTrack,
}: PlayerEqualizerDrawerProps) {
  return (
    <>
      <CollapsibleRegion isOpen={isEqExpanded}>
        <Surface tone="canvas-subtle" border="top" padding="bar-sm">
          <div className="mb-1.5 flex items-center justify-between text-2xs font-semibold uppercase tracking-wider text-muted-foreground">
            <span>Equalizador (3 Bandas)</span>
            <Button variant="ghost" size="xs" onClick={onResetEqualizer} title="Restaurar equalizador (0 dB)">
              <RotateCcw className="h-2.5 w-2.5" />
              <span>Restaurar</span>
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-2xs">
            {(['low', 'mid', 'high'] as const).map(band => {
              const bandValue = equalizer[band];
              return (
                <Surface
                  key={band}
                  tone="elevated"
                  border="all"
                  radius="sm"
                  padding="xs"
                  gap="sm"
                  className="flex flex-col items-center"
                >
                  <span className="text-muted-foreground">{BAND_LABELS[band]}</span>
                  <div className="w-full py-1">
                    <Slider
                      size="sm"
                      min={-12}
                      max={12}
                      step={0.5}
                      value={[bandValue]}
                      aria-label={BAND_LABELS[band]}
                      onValueChange={([nextValue]) => {
                        if (nextValue !== undefined) onUpdateEqualizer({ [band]: nextValue });
                      }}
                    />
                  </div>
                  <span className="font-mono text-2xs tabular-nums text-muted-foreground">
                    {bandValue > 0 ? `+${bandValue}` : bandValue} dB
                  </span>
                </Surface>
              );
            })}
          </div>
        </Surface>
      </CollapsibleRegion>

      {audioQueue.length > 1 && (
        <Surface border="top" overflow="y-auto" divided className="max-h-24">
          {audioQueue.map(track => {
            const isSelected = currentTrackId === track.id;
            return (
              <Button
                key={track.id}
                variant={isSelected ? 'subtle' : 'menu'}
                size="menu"
                onClick={() => onSelectTrack(track)}
                className="justify-between"
              >
                <span className="truncate pr-2">{track.title}</span>
                {track.durationSeconds > 0 && (
                  <span className="shrink-0 font-mono text-2xs tabular-nums text-subtle-foreground">
                    {formatPlaybackTime(track.durationSeconds)}
                  </span>
                )}
              </Button>
            );
          })}
        </Surface>
      )}
    </>
  );
}
