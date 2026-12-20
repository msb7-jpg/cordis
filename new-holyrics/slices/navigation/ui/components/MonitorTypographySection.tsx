/**
 * @module slices/navigation/ui/components/MonitorTypographySection
 * @description Seção de resolução, família tipográfica, escala de texto e margem segura do projetor.
 */

import { Field } from '@ui/components/ui/label';
import { Select } from '@ui/components/ui/select';
import { Slider } from '@ui/components/ui/slider';
import { Surface } from '@ui/components/ui/surface';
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
    <Surface
      as="section"
      tone="base-subtle"
      border="all"
      radius="lg"
      padding="md"
      gap="lg"
      className="grid grid-cols-1 sm:grid-cols-2"
    >
      <Field label="Resolução e Proporção">
        <Select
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
        >
          {RESOLUTION_PRESETS.map(preset => (
            <option key={preset.label} value={`${preset.width}x${preset.height}`}>
              {preset.label}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Fonte de Saída">
        <Select
          value={draft.fontFamily}
          onChange={event => onUpdateDraft(prev => ({ ...prev, fontFamily: event.target.value }))}
        >
          {PROJECTION_FONT_FAMILIES.map(font => (
            <option key={font.label} value={font.value}>
              {font.label}
            </option>
          ))}
        </Select>
      </Field>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-caption text-muted-foreground">
          <span>Escala de Texto</span>
          <span className="font-mono tabular-nums text-foreground-secondary">
            {Math.round(draft.fontSizeScale * 100)}%
          </span>
        </div>
        <Slider
          min={0.7}
          max={1.6}
          step={0.05}
          aria-label="Escala de Texto"
          value={draft.fontSizeScale}
          onChange={event =>
            onUpdateDraft(prev => ({
              ...prev,
              fontSizeScale: Number(event.target.value),
            }))
          }
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-caption text-muted-foreground">
          <span>Margem Segura (Safe Area)</span>
          <span className="font-mono tabular-nums text-foreground-secondary">{draft.safeAreaMarginPercent}%</span>
        </div>
        <Slider
          min={0}
          max={20}
          step={1}
          aria-label="Margem Segura"
          value={draft.safeAreaMarginPercent}
          onChange={event =>
            onUpdateDraft(prev => ({
              ...prev,
              safeAreaMarginPercent: Number(event.target.value),
            }))
          }
        />
      </div>
    </Surface>
  );
}
