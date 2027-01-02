/**
 * @module slices/navigation/ui/components/MonitorTypographySection
 * @description Seção limpa de resolução e proporção da saída de vídeo.
 */

import { Field, Label } from '@ui/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui/components/ui/select';
import { Switch } from '@ui/components/ui/switch';
import type { ProjectorDisplayConfig } from '../../../contracts/projector-contracts';
import { RESOLUTION_PRESETS } from '../../utils/projector-presets';

/**
 * Propriedades da seção de resolução do projetor.
 */
interface MonitorTypographySectionProps {
  draft: ProjectorDisplayConfig;
  onUpdateDraft: (updater: (prev: ProjectorDisplayConfig) => ProjectorDisplayConfig) => void;
}

/**
 * Controle de resolução, proporção e apresentação automática no monitor secundário.
 */
export function MonitorTypographySection({ draft, onUpdateDraft }: MonitorTypographySectionProps) {
  const selectedResolutionKey = `${draft.resolution.width}x${draft.resolution.height}`;

  return (
    <section className="flex flex-col gap-4">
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

      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <Label size="caption" tone="default">
            Abrir automaticamente no 2º monitor
          </Label>
          <span className="text-2xs text-subtle-foreground">
            Exibe o papel de parede em tela cheia ao iniciar sem roubar o foco.
          </span>
        </div>
        <Switch
          checked={draft.autoPresentOnSecondary}
          aria-label="Abrir automaticamente no 2º monitor"
          onCheckedChange={checked =>
            onUpdateDraft(prev => ({
              ...prev,
              autoPresentOnSecondary: checked,
            }))
          }
        />
      </div>
    </section>
  );
}
