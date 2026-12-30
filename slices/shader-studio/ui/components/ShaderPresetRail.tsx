/**
 * @module slices/shader-studio/ui/components/ShaderPresetRail
 * @description Faixa horizontal de presets em proporção 16:9 com miniaturas estáticas reais WebGL (`MediaThumbCard`).
 */

import { Label } from '@ui/components/ui/label';
import { MediaThumbCard } from '@ui/components/ui/media-thumb-card';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import type { ShaderFamily, ShaderPreset } from '../../contracts/shader-studio-contracts';
import { SHADER_PRESETS } from '../engine/shader-presets';
import { useShaderThumbnails } from '../hooks/useShaderThumbnails';

interface ShaderPresetRailProps {
  activePresetId: string;
  onSelectPreset: (preset: ShaderPreset) => void;
}

const FAMILY_LABELS: Record<ShaderFamily, string> = {
  volumetric: 'Volumétrico',
  'chromatic-flame': 'Chama',
  'organic-gradient': 'Gradiente',
};

const PRESET_SWATCH_CLASSES: Record<string, string> = {
  'flame-ethereal-classic': 'bg-gradient-to-tr from-frost/80 via-info/60 to-warning/70',
  'flame-hypnotic-slow': 'bg-gradient-to-tr from-frost/70 via-info/55 to-warning/60',
  'flame-deep-ultraviolet': 'bg-gradient-to-tr from-frost/70 via-info/80 to-destructive/60',
  'flame-amber-spirit': 'bg-gradient-to-tr from-frost/50 via-warning/75 to-destructive/60',
  'flame-frozen-plasma': 'bg-gradient-to-tr from-frost/90 via-info/65 to-accent/30',
  'huly-cobalt': 'bg-gradient-to-br from-frost/60 via-info/70 to-well',
  'huly-glory-amber': 'bg-gradient-to-br from-warning/80 via-warning/35 to-well',
  'huly-sanctuary-cyan': 'bg-gradient-to-br from-frost/80 via-live/55 to-well',
  'huly-violet-fire': 'bg-gradient-to-br from-info/80 via-destructive/55 to-well',
  'huly-river-horizon': 'bg-gradient-to-r from-info/50 via-frost/80 to-well',
  'aurora-emerald': 'bg-gradient-to-br from-live/70 via-frost/45 to-well',
  'liquid-silk-worship': 'bg-gradient-to-br from-info/55 via-warning/55 to-well',
  'sanctuary-nebula': 'bg-gradient-to-br from-frost/55 via-info/45 to-well',
  'obsidian-velvet': 'bg-gradient-to-br from-elevated via-hover to-well',
  'volumetric-cross': 'bg-gradient-to-br from-frost/55 via-warning/55 to-well',
  'communion-embers': 'bg-gradient-to-br from-destructive/70 via-warning/45 to-well',
  'easter-sunrise': 'bg-gradient-to-br from-warning/85 via-warning/40 to-well',
  'mesh-sanctuary': 'bg-gradient-to-br from-info/55 via-frost/30 to-well',
};

/**
 * Exibe cards de preset em 16:9 numa faixa horizontal rolável com captura estática real WebGL e barra translúcida.
 *
 * @param props - Propriedades da faixa de presets.
 * @returns Elemento JSX da faixa horizontal de presets.
 */
export function ShaderPresetRail({ activePresetId, onSelectPreset }: ShaderPresetRailProps) {
  const thumbnails = useShaderThumbnails();

  return (
    <div className="flex w-full min-w-0 shrink-0 flex-col gap-2">
      <Label uppercase tone="muted" size="caption">
        Presets
      </Label>
      <ScrollArea orientation="horizontal" className="w-full min-w-0">
        <div className="flex flex-row gap-2.5 pb-2.5">
          {SHADER_PRESETS.map(preset => {
            const isSelected = preset.id === activePresetId;
            const thumbUrl = thumbnails[preset.id];
            const swatchClass = PRESET_SWATCH_CLASSES[preset.id] ?? 'bg-elevated';

            return (
              <MediaThumbCard
                key={preset.id}
                variant={isSelected ? 'selected' : 'default'}
                aspectRatio="16/9"
                className="w-36 shrink-0"
                preview={
                  thumbUrl ? (
                    <img src={thumbUrl} alt="" className="h-full w-full object-cover" draggable={false} />
                  ) : (
                    <div className={`h-full w-full ${swatchClass}`} aria-hidden="true" />
                  )
                }
                title={preset.name}
                meta={FAMILY_LABELS[preset.family]}
                onClick={() => onSelectPreset(preset)}
              />
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
