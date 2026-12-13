/**
 * @module slices/navigation/ui/components/ThemeBackgroundPicker
 * @description Seletor de camada de fundo (nenhum, cor sólida ou mídia visual) para o Tema Global.
 */

import { Film, Check } from 'lucide-react';
import type { MediaItem } from '@slices/media/contracts/media-contracts';
import type { ThemeBackgroundLayer } from '../../contracts/projector-contracts';

/**
 * Propriedades do seletor de camada de fundo do Tema Global.
 */
interface ThemeBackgroundPickerProps {
  label: string;
  value: ThemeBackgroundLayer;
  mediaItems: MediaItem[];
  allowNoneLabel: string;
  onChange: (nextLayer: ThemeBackgroundLayer) => void;
}

/**
 * Permite selecionar fundo padrão, cor sólida ou mídia visual da biblioteca para o Tema Global.
 */
export function ThemeBackgroundPicker({
  label,
  value,
  mediaItems,
  allowNoneLabel,
  onChange,
}: ThemeBackgroundPickerProps) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-zinc-800/80 bg-zinc-900/35 p-3.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">{label}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChange({ type: 'none', source: '', muted: true, loop: false })}
            className={`rounded px-2 py-0.5 text-[10px] font-medium border transition ${
              value.type === 'none'
                ? 'border-sky-400 bg-sky-950/40 text-sky-200'
                : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {allowNoneLabel}
          </button>
          <label className="flex items-center gap-1 rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[10px] text-zinc-300 cursor-pointer">
            <span>Cor Sólida</span>
            <input
              type="color"
              value={value.type === 'color' && value.source ? value.source : '#0F172A'}
              onChange={event =>
                onChange({
                  type: 'color',
                  source: event.target.value,
                  muted: true,
                  loop: false,
                })
              }
              className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
            />
          </label>
        </div>
      </div>

      {mediaItems.length === 0 ? (
        <p className="text-[11px] text-zinc-500 italic py-2">
          Importe imagens ou vídeos nas abas laterais para selecioná-los aqui.
        </p>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-36 overflow-y-auto pr-1">
          {mediaItems.map(item => {
            const streamUrl = `/api/media/stream/${encodeURIComponent(item.id)}`;
            const isSelected = value.source === streamUrl && value.type !== 'none';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  onChange({
                    type: item.type === 'VIDEO' ? 'video' : 'image',
                    source: streamUrl,
                    loop: item.type === 'VIDEO',
                    muted: true,
                  })
                }
                className={`relative flex flex-col rounded-md overflow-hidden border text-left transition ${
                  isSelected ? 'border-sky-400 ring-2 ring-sky-400/70' : 'border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="relative h-12 w-full bg-black flex items-center justify-center overflow-hidden">
                  {item.type === 'IMAGE' ? (
                    <img
                      src={`/api/media/thumb/${encodeURIComponent(item.id)}`}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Film className="h-4 w-4 text-zinc-400" />
                  )}
                  <span className="absolute left-1 top-1 rounded bg-black/75 px-1 text-[8px] font-mono text-zinc-300">
                    {item.type === 'VIDEO' ? 'VÍDEO' : 'IMG'}
                  </span>
                  {isSelected && (
                    <span className="absolute right-1 bottom-1 rounded-full bg-sky-500 p-0.5 text-zinc-950">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                  )}
                </div>
                <span className="truncate px-1.5 py-1 text-[10px] text-zinc-300 bg-zinc-900">{item.name}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
