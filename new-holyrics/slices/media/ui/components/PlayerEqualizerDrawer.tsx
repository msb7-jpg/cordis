/**
 * @module slices/media/ui/components/PlayerEqualizerDrawer
 * @description Gaveta do equalizador paramétrico de 3 bandas e lista da fila de áudio do player unificado.
 */

import { RotateCcw } from 'lucide-react';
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
      {isEqExpanded && (
        <div className="border-t border-zinc-800 bg-zinc-950/60 px-2.5 py-2">
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            <span>Equalizador (3 Bandas)</span>
            <button
              type="button"
              onClick={onResetEqualizer}
              className="flex items-center gap-1 text-zinc-400 hover:text-zinc-200"
              title="Restaurar equalizador (0 dB)"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              <span>Reset</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
            {(['low', 'mid', 'high'] as const).map(band => {
              const labels = { low: 'Graves', mid: 'Médios', high: 'Agudos' };
              const bandValue = equalizer[band];
              return (
                <div key={band} className="flex flex-col items-center rounded bg-zinc-800 p-1.5 border border-zinc-800">
                  <span className="text-zinc-400">{labels[band]}</span>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={0.5}
                    value={bandValue}
                    onChange={event => onUpdateEqualizer({ [band]: parseFloat(event.target.value) })}
                    className="my-1 h-1 w-full cursor-pointer appearance-none rounded bg-zinc-950 accent-sky-400"
                  />
                  <span className="tabular-nums font-mono text-[9px] text-zinc-400">
                    {bandValue > 0 ? `+${bandValue}` : bandValue} dB
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {audioQueue.length > 1 && (
        <div className="border-t border-zinc-800 max-h-24 overflow-y-auto divide-y divide-white/5">
          {audioQueue.map(track => {
            const isSelected = currentTrackId === track.id;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => onSelectTrack(track)}
                className={`flex w-full items-center justify-between px-2.5 py-1.5 text-left text-[11px] transition ${
                  isSelected ? 'bg-zinc-800 text-zinc-100 font-medium' : 'text-zinc-400 hover:bg-zinc-800/60'
                }`}
              >
                <span className="truncate pr-2">{track.title}</span>
                {track.durationSeconds > 0 && (
                  <span className="tabular-nums font-mono text-[10px] text-zinc-500">
                    {formatPlaybackTime(track.durationSeconds)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
