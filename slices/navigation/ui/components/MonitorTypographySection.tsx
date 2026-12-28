/**
 * @module slices/navigation/ui/components/MonitorTypographySection
 * @description Seção limpa de resolução e proporção da saída de vídeo.
 */

import { Field } from '@ui/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui/components/ui/select';
import type { ProjectorDisplayConfig } from '../../contracts/projector-contracts';
import { RESOLUTION_PRESETS } from '../hooks/projector-presets';

/**
 * Propriedades da seção de resolução do projetor.
 */
interface MonitorTypographySectionProps {
  draft: ProjectorDisplayConfig;
  onUpdateDraft: (updater: (prev: ProjectorDisplayConfig) => ProjectorDisplayConfig) => void;
}

/**
 * Controle de resolução e proporção da saída de projeção.
 */
export function MonitorTypographySection({ draft, onUpdateDraft }: MonitorTypographySectionProps) {
  const selectedResolutionKey = `${draft.resolution.width}x${draft.resolution.height}`;

  return (
    <section className="flex flex-col">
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
    </section>
  );
}
