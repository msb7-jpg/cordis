/**
 * @module slices/navigation/ui/components/ThemeTransitionsSection
 * @description Seção em 2 colunas (palco 16:9 + painel lateral) para configurar transições de texto e mídia no Tema Global.
 */

import { useSignal } from '@preact/signals-react';
import { Button } from '@ui/components/ui/button';
import { Play } from '@ui/components/ui/icons';
import { Field, Label } from '@ui/components/ui/label';
import type { SlideTransitionPreset } from '@ui/components/ui/motion/slide-transition-stage';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Slider } from '@ui/components/ui/slider';
import { Surface } from '@ui/components/ui/surface';
import type { GlobalThemeConfig, MediaSlideTransition, TextSlideTransition } from '../../contracts/projector-contracts';
import { ThemeTransitionPreviewStage } from './ThemeTransitionPreviewStage';

/**
 * Propriedades da seção de configuração de transições de slides do Tema Global.
 */
interface ThemeTransitionsSectionProps {
  draft: GlobalThemeConfig;
  onUpdateDraft: (updater: (prev: GlobalThemeConfig) => GlobalThemeConfig) => void;
}

const TEXT_OPTIONS: Array<{ value: TextSlideTransition; label: string }> = [
  { value: 'none', label: 'Nenhuma' },
  { value: 'fade', label: 'Fade' },
  { value: 'slide', label: 'Slide' },
  { value: 'zoom', label: 'Zoom' },
  { value: 'blur', label: 'Blur' },
];

const MEDIA_OPTIONS: Array<{ value: MediaSlideTransition; label: string }> = [
  { value: 'none', label: 'Nenhuma' },
  { value: 'fade', label: 'Fade' },
  { value: 'slide', label: 'Slide' },
  { value: 'zoom', label: 'Zoom' },
  { value: 'curtain', label: 'Cortina' },
  { value: 'iris', label: 'Íris' },
  { value: 'cube', label: 'Cubo 3D' },
];

/**
 * Configura transições independentes para texto ao vivo e lâminas/imagens em layout 2 colunas com palco 16:9.
 */
export function ThemeTransitionsSection({ draft, onUpdateDraft }: ThemeTransitionsSectionProps) {
  const previewProfile = useSignal<'TEXT' | 'MEDIA'>('TEXT');
  const previewSlide = useSignal(0);

  const activePreset: SlideTransitionPreset =
    previewProfile.value === 'TEXT' ? draft.textTransition : draft.mediaTransition;
  const activeDuration = previewProfile.value === 'TEXT' ? draft.textTransitionMs : draft.mediaTransitionMs;

  return (
    <div className="flex h-full min-h-0 flex-col md:flex-row">
      <ThemeTransitionPreviewStage
        draft={draft}
        previewProfile={previewProfile.value}
        previewSlide={previewSlide.value}
        activePreset={activePreset}
        activeDuration={activeDuration}
      />

      <Surface
        tone="base"
        border="left"
        padding="md"
        gap="lg"
        className="flex h-full min-h-0 w-full shrink-0 flex-col justify-between overflow-y-auto md:w-72"
      >
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2.5">
            <Label uppercase tone="muted" size="caption">
              Letras, Bíblia & Texto
            </Label>
            <SegmentedControl size="sm" tone="recessed" className="flex-wrap">
              {TEXT_OPTIONS.map(option => (
                <SegmentedControlItem
                  key={option.value}
                  size="sm"
                  active={draft.textTransition === option.value}
                  onClick={() => {
                    previewProfile.value = 'TEXT';
                    onUpdateDraft(prev => ({ ...prev, textTransition: option.value }));
                  }}
                >
                  {option.label}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
            <Field label={`Duração (${draft.textTransitionMs} ms)`}>
              <Slider
                min={80}
                max={1000}
                step={20}
                disabled={draft.textTransition === 'none'}
                value={[draft.textTransitionMs]}
                onValueChange={([value]) => {
                  if (value !== undefined) onUpdateDraft(prev => ({ ...prev, textTransitionMs: value }));
                }}
              />
            </Field>
          </div>

          <div className="flex flex-col gap-2.5">
            <Label uppercase tone="muted" size="caption">
              PPTX, PDF & Imagens
            </Label>
            <SegmentedControl size="sm" tone="recessed" className="flex-wrap">
              {MEDIA_OPTIONS.map(option => (
                <SegmentedControlItem
                  key={option.value}
                  size="sm"
                  active={draft.mediaTransition === option.value}
                  onClick={() => {
                    previewProfile.value = 'MEDIA';
                    onUpdateDraft(prev => ({ ...prev, mediaTransition: option.value }));
                  }}
                >
                  {option.label}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
            <Field label={`Duração (${draft.mediaTransitionMs} ms)`}>
              <Slider
                min={80}
                max={1000}
                step={20}
                disabled={draft.mediaTransition === 'none'}
                value={[draft.mediaTransitionMs]}
                onValueChange={([value]) => {
                  if (value !== undefined) onUpdateDraft(prev => ({ ...prev, mediaTransitionMs: value }));
                }}
              />
            </Field>
          </div>
        </div>

        <Button
          size="sm"
          variant="secondary"
          className="w-full"
          onClick={() => {
            previewSlide.value = previewSlide.value === 0 ? 1 : 0;
          }}
        >
          <Play className="h-3.5 w-3.5" />
          <span>Testar transição</span>
        </Button>
      </Surface>
    </div>
  );
}
