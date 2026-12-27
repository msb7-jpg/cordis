/**
 * @module slices/navigation/ui/components/MonitorTypographySection
 * @description Seção de resolução, família tipográfica, escala de texto e margem segura do projetor.
 */

import { Field } from '@ui/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui/components/ui/select';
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
    <Surface as="section" gap="lg" className="grid grid-cols-1 sm:grid-cols-2">
      <Field label="Resolução e Proporção">
        <Select
          value={selectedResolutionKey}
          onValueChange={nextValue => {
            const found = RESOLUTION_PRESETS.find(preset => `${preset.width}x${preset.height}` === nextValue);
            if (found) {
              onUpdateDraft(prev => ({
                ...prev,
                aspectRatio: found.aspectRatio,
                resolution: { width: found.width, height: found.height },
              }));
            }
          }}
        >
          <SelectTrigger aria-label="Resolução e Proporção">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RESOLUTION_PRESETS.map(preset => (
              <SelectItem key={preset.label} value={`${preset.width}x${preset.height}`}>
                {preset.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field label="Fonte de Saída">
        <Select
          value={draft.fontFamily}
          onValueChange={nextFont => onUpdateDraft(prev => ({ ...prev, fontFamily: nextFont }))}
        >
          <SelectTrigger aria-label="Fonte de Saída">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PROJECTION_FONT_FAMILIES.map(font => (
              <SelectItem key={font.label} value={font.value}>
                {font.label}
              </SelectItem>
            ))}
          </SelectContent>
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
          value={[draft.fontSizeScale]}
          onValueChange={([nextValue]) => {
            if (nextValue !== undefined) {
              onUpdateDraft(prev => ({ ...prev, fontSizeScale: nextValue }));
            }
          }}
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
          value={[draft.safeAreaMarginPercent]}
          onValueChange={([nextValue]) => {
            if (nextValue !== undefined) {
              onUpdateDraft(prev => ({ ...prev, safeAreaMarginPercent: nextValue }));
            }
          }}
        />
      </div>
    </Surface>
  );
}
