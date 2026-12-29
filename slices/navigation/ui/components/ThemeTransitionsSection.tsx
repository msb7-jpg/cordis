/**
 * @module slices/navigation/ui/components/ThemeTransitionsSection
 * @description Seção de configuração dos dois perfis de transição de slides no Tema Global (`Letras/Bíblia` e `PPTX/Imagens`).
 */

import { useSignal } from '@preact/signals-react';
import { Button } from '@ui/components/ui/button';
import { Field, Label } from '@ui/components/ui/label';
import { SlideTransitionStage, type SlideTransitionPreset } from '@ui/components/ui/motion/slide-transition-stage';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Slider } from '@ui/components/ui/slider';
import { Surface } from '@ui/components/ui/surface';
import type { GlobalThemeConfig, MediaSlideTransition, TextSlideTransition } from '../../contracts/projector-contracts';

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
 * Configura transições independentes para texto ao vivo e lâminas/imagens com prévia 16:9 testável.
 */
export function ThemeTransitionsSection({ draft, onUpdateDraft }: ThemeTransitionsSectionProps) {
  const previewProfile = useSignal<'TEXT' | 'MEDIA'>('TEXT');
  const previewSlide = useSignal(0);

  const activePreset: SlideTransitionPreset =
    previewProfile.value === 'TEXT' ? draft.textTransition : draft.mediaTransition;
  const activeDuration = previewProfile.value === 'TEXT' ? draft.textTransitionMs : draft.mediaTransitionMs;

  return (
    <div className="flex flex-col gap-6 text-xs">
      <div className="flex flex-col gap-3">
        <Label uppercase tone="muted" size="caption">
          Letras, Bíblia & Texto
        </Label>
        <SegmentedControl size="sm" tone="recessed">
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

      <div className="flex flex-col gap-3">
        <Label uppercase tone="muted" size="caption">
          PPTX, PDF & Imagens
        </Label>
        <SegmentedControl size="sm" tone="recessed">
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

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <Label uppercase tone="muted" size="caption">
            Prévia ({previewProfile.value === 'TEXT' ? 'Texto' : 'Mídia / PPTX'})
          </Label>
          <Button
            size="xs"
            variant="secondary"
            onClick={() => {
              previewSlide.value = previewSlide.value === 0 ? 1 : 0;
            }}
          >
            Testar transição
          </Button>
        </div>
        <Surface tone="well" border="all" radius="lg" overflow="hidden" className="relative h-36 w-full">
          <SlideTransitionStage
            contentKey={`${previewProfile.value}:${previewSlide.value}`}
            preset={activePreset}
            durationMs={activeDuration}
            direction={previewSlide.value === 1 ? 1 : -1}
          >
            <Surface
              tone={previewSlide.value === 0 ? 'canvas' : 'elevated'}
              className="flex h-full w-full items-center justify-center"
            >
              <div className="flex flex-col items-center justify-center gap-1 px-6 text-center">
                <span className="text-sm font-semibold text-foreground-strong">
                  {previewSlide.value === 0
                    ? 'Santo é o Senhor dos Exércitos'
                    : 'Toda a terra está cheia da Tua glória'}
                </span>
                <span className="font-mono text-2xs text-subtle-foreground">
                  {previewProfile.value === 'TEXT' ? 'Perfil Texto' : 'Perfil PPTX / Imagem'} · {activePreset}
                </span>
              </div>
            </Surface>
          </SlideTransitionStage>
        </Surface>
      </div>
    </div>
  );
}
