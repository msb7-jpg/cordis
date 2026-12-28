/**
 * @module slices/navigation/ui/components/MonitorTypographySection
 * @description Seção de resolução/proporção da saída e atalho direto para tipografia no Tema Global (Opção A).
 */

import { Paintbrush } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Field } from '@ui/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui/components/ui/select';
import { Surface } from '@ui/components/ui/surface';
import type { ProjectorDisplayConfig } from '../../contracts/projector-contracts';
import { RESOLUTION_PRESETS } from '../hooks/projector-presets';

/**
 * Propriedades da seção de resolução e link de tipografia do projetor.
 */
interface MonitorTypographySectionProps {
  draft: ProjectorDisplayConfig;
  onUpdateDraft: (updater: (prev: ProjectorDisplayConfig) => ProjectorDisplayConfig) => void;
  onOpenTheme?: () => void;
}

/**
 * Controles de resolução da saída com redirecionamento claro para `ProjectionThemeModal` (fonte única de tipografia).
 */
export function MonitorTypographySection({ draft, onUpdateDraft, onOpenTheme }: MonitorTypographySectionProps) {
  const selectedResolutionKey = `${draft.resolution.width}x${draft.resolution.height}`;

  return (
    <Surface as="section" gap="md" className="grid grid-cols-1 items-end sm:grid-cols-2">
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

      {onOpenTheme && (
        <Surface tone="base-subtle" radius="lg" padding="sm" gap="md" className="flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-xs font-medium text-foreground">Tipografia e Margem Segura</p>
            <p className="truncate text-caption text-muted-foreground">Configuradas no Tema Global da projeção</p>
          </div>
          <Button variant="secondary" size="sm" onClick={onOpenTheme} className="shrink-0">
            <Paintbrush className="h-3.5 w-3.5" />
            <span>Abrir Tema</span>
          </Button>
        </Surface>
      )}
    </Surface>
  );
}
