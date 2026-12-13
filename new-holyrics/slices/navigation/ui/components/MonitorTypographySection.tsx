/**
 * @module slices/navigation/ui/components/MonitorTypographySection
 * @description Seção de resolução, família tipográfica, escala de texto e margem segura do projetor.
 */

import type { ProjectorDisplayConfig } from '../../contracts/projector-contracts';
import { PROJECTION_FONT_FAMILIES, RESOLUTION_PRESETS } from '../hooks/projector-presets';

/**
 * Propriedades da seção de resolução e tipografia do projetor.
 */
interface MonitorTypographySectionProps {
  draft: ProjectorDisplayConfig;
  onUpdateDraft: (updater: (prev: ProjectorDisplayConfig) => ProjectorDisplayConfig) => void;
}

/**
 * Controles de resolução, fonte de saída, escala tipográfica e margem segura do telão.
 */
export function MonitorTypographySection({ draft, onUpdateDraft }: MonitorTypographySectionProps) {
  const selectedResolutionKey = `${draft.resolution.width}x${draft.resolution.height}`;

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg border border-zinc-800/80 bg-zinc-900/35 p-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-[11px] font-medium text-zinc-400">Resolução e Proporção</span>
        <select
          value={selectedResolutionKey}
          onChange={event => {
            const found = RESOLUTION_PRESETS.find(preset => `${preset.width}x${preset.height}` === event.target.value);
            if (found) {
              onUpdateDraft(prev => ({
                ...prev,
                aspectRatio: found.aspectRatio,
                resolution: { width: found.width, height: found.height },
              }));
            }
          }}
          className="rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-zinc-600"
        >
          {RESOLUTION_PRESETS.map(preset => (
            <option key={preset.label} value={`${preset.width}x${preset.height}`}>
              {preset.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-[11px] font-medium text-zinc-400">Fonte de Saída</span>
        <select
          value={draft.fontFamily}
          onChange={event => onUpdateDraft(prev => ({ ...prev, fontFamily: event.target.value }))}
          className="rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-zinc-600"
        >
          {PROJECTION_FONT_FAMILIES.map(font => (
            <option key={font.label} value={font.value}>
              {font.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-[11px] text-zinc-400">
          <span>Escala de Texto</span>
          <span className="font-mono tabular-nums text-zinc-200">{Math.round(draft.fontSizeScale * 100)}%</span>
        </div>
        <input
          type="range"
          min={0.7}
          max={1.6}
          step={0.05}
          value={draft.fontSizeScale}
          onChange={event =>
            onUpdateDraft(prev => ({
              ...prev,
              fontSizeScale: Number(event.target.value),
            }))
          }
          className="accent-zinc-200"
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-[11px] text-zinc-400">
          <span>Margem Segura (Safe Area)</span>
          <span className="font-mono tabular-nums text-zinc-200">{draft.safeAreaMarginPercent}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={20}
          step={1}
          value={draft.safeAreaMarginPercent}
          onChange={event =>
            onUpdateDraft(prev => ({
              ...prev,
              safeAreaMarginPercent: Number(event.target.value),
            }))
          }
          className="accent-zinc-200"
        />
      </label>
    </section>
  );
}
