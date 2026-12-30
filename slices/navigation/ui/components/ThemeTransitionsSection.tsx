/**
 * @module slices/navigation/ui/components/ThemeTransitionsSection
 * @description Palco 16:9 em largura total com barra horizontal compacta exibindo apenas o perfil selecionado.
 */

import { useSignal } from '@preact/signals-react';
import { Button } from '@ui/components/ui/button';
import { Play } from '@ui/components/ui/icons';
import { Label } from '@ui/components/ui/label';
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
 * Configura transições independentes para texto ao vivo e lâminas/imagens com zero desperdício lateral.
 */
export function ThemeTransitionsSection({ draft, onUpdateDraft }: ThemeTransitionsSectionProps) {
  const previewProfile = useSignal<'TEXT' | 'MEDIA'>('TEXT');
  const previewSlide = useSignal(0);

  const isText = previewProfile.value === 'TEXT';
  const activePreset: SlideTransitionPreset = isText ? draft.textTransition : draft.mediaTransition;
  const activeDuration = isText ? draft.textTransitionMs : draft.mediaTransitionMs;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ThemeTransitionPreviewStage
        draft={draft}
        previewProfile={previewProfile.value}
        previewSlide={previewSlide.value}
        activePreset={activePreset}
        activeDuration={activeDuration}
      />

      <Surface tone="base" border="top" padding="none" className="shrink-0">
        <div className="flex flex-col gap-3 px-5 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SegmentedControl size="sm" tone="recessed">
              <SegmentedControlItem
                size="sm"
                active={isText}
                onClick={() => {
                  previewProfile.value = 'TEXT';
                }}
              >
                Letras, Bíblia & Texto
              </SegmentedControlItem>
              <SegmentedControlItem
                size="sm"
                active={!isText}
                onClick={() => {
                  previewProfile.value = 'MEDIA';
                }}
              >
                PPTX, PDF & Imagens
              </SegmentedControlItem>
            </SegmentedControl>

            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                previewSlide.value = previewSlide.value === 0 ? 1 : 0;
              }}
            >
              <Play className="h-3.5 w-3.5" />
              <span>Testar transição</span>
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            {isText ? (
              <SegmentedControl size="sm" tone="recessed">
                {TEXT_OPTIONS.map(option => (
                  <SegmentedControlItem
                    key={option.value}
                    size="sm"
                    active={draft.textTransition === option.value}
                    onClick={() => onUpdateDraft(prev => ({ ...prev, textTransition: option.value }))}
                  >
                    {option.label}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
            ) : (
              <SegmentedControl size="sm" tone="recessed">
                {MEDIA_OPTIONS.map(option => (
                  <SegmentedControlItem
                    key={option.value}
                    size="sm"
                    active={draft.mediaTransition === option.value}
                    onClick={() => onUpdateDraft(prev => ({ ...prev, mediaTransition: option.value }))}
                  >
                    {option.label}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
            )}

            <div className="flex min-w-52 flex-1 items-center gap-3 sm:max-w-72">
              <Label size="caption" tone="muted" className="shrink-0">
                Duração
              </Label>
              <Slider
                className="flex-1"
                min={80}
                max={1000}
                step={20}
                disabled={activePreset === 'none'}
                value={[activeDuration]}
                onValueChange={([value]) => {
                  if (value === undefined) return;
                  onUpdateDraft(prev =>
                    isText ? { ...prev, textTransitionMs: value } : { ...prev, mediaTransitionMs: value },
                  );
                }}
              />
              <span className="w-12 shrink-0 text-right font-mono text-2xs tabular-nums text-subtle-foreground">
                {activeDuration} ms
              </span>
            </div>
          </div>
        </div>
      </Surface>
    </div>
  );
}
