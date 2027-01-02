/**
 * @module slices/navigation/ui/components/ThemeTypographyPreview
 * @description Prévia 16:9 fiel do texto de projeção em tempo real com presets de densidade e guias de margem segura.
 */

import { INITIAL_SCREEN_STATE, type MasterMode, type ScreenState } from '@cordis/core';
import { useSignal } from '@preact/signals-react';
import { AspectFitFrame } from '@ui/components/ui/aspect-fit-frame';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { SquareDashed } from '@ui/components/ui/icons';
import { Label } from '@ui/components/ui/label';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Surface } from '@ui/components/ui/surface';
import type { GlobalThemeConfig } from '../../../contracts/projector-contracts';
import { ProjectorScreen } from '../projector/ProjectorScreen';

/** Propriedades da prévia de tipografia do Tema Global. */
interface ThemeTypographyPreviewProps {
  draft: GlobalThemeConfig;
}

type SamplePresetId = 'two-lines' | 'four-lines' | 'verse';

interface SamplePresetConfig {
  id: SamplePresetId;
  label: string;
  mode: MasterMode;
  title: string;
  content: readonly string[];
  reference?: string;
}

const SAMPLE_PRESETS: readonly SamplePresetConfig[] = [
  {
    id: 'two-lines',
    label: '2 linhas',
    mode: 'SONG',
    title: 'Prévia do Tema',
    content: ['Grandioso és Tu, meu Deus', 'Em todo o tempo fiel'],
  },
  {
    id: 'four-lines',
    label: '4 linhas',
    mode: 'SONG',
    title: 'Prévia do Tema',
    content: [
      'Quando entro em Tua presença',
      'Sinto a paz que excede a mente',
      'Todo o meu louvor entrego a Ti',
      'Pois Tu és digno eternamente',
    ],
  },
  {
    id: 'verse',
    label: 'Versículo',
    mode: 'BIBLE',
    title: 'Salmos 23:1',
    content: ['O Senhor é o meu pastor; de nada terei falta.'],
    reference: 'Salmos 23:1 · ACF',
  },
] as const;

/**
 * Renderiza o `ProjectorScreen` real em escala 16:9 refletindo o rascunho de tipografia, densidade e guias de margem.
 */
export function ThemeTypographyPreview({ draft }: ThemeTypographyPreviewProps) {
  const activePresetId = useSignal<SamplePresetId>('two-lines');
  const showGuides = useSignal(true);
  const activePreset = SAMPLE_PRESETS.find(preset => preset.id === activePresetId.value) ?? SAMPLE_PRESETS[0]!;

  const previewState: ScreenState = {
    ...INITIAL_SCREEN_STATE,
    mode: activePreset.mode,
    background: INITIAL_SCREEN_STATE.background,
    foreground: {
      ...INITIAL_SCREEN_STATE.foreground,
      title: activePreset.title,
      content: [...activePreset.content],
      reference: activePreset.reference,
      slideIndex: 0,
      totalSlides: 1,
    },
  };

  return (
    <div className="flex min-w-0 flex-col gap-3" data-testid="theme-typography-preview">
      <div className="flex items-center justify-between gap-2">
        <Label size="caption" tone="muted" uppercase>
          Prévia da Projeção
        </Label>
        <Badge variant="secondary" size="xs">
          16:9
        </Badge>
      </div>

      <Surface tone="well" border="all" radius="lg" padding="xs" overflow="hidden" className="w-full">
        <div className="aspect-video w-full">
          <AspectFitFrame ratio="16/9" className="h-full w-full">
            <ProjectorScreen state={previewState} globalTheme={draft} isPreview showSafeAreaGuide={showGuides.value} />
          </AspectFitFrame>
        </div>
      </Surface>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl size="sm" tone="recessed" layout="inline">
          {SAMPLE_PRESETS.map(preset => (
            <SegmentedControlItem
              key={preset.id}
              size="sm"
              active={activePresetId.value === preset.id}
              onClick={() => {
                activePresetId.value = preset.id;
              }}
            >
              {preset.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>

        <Button
          variant={showGuides.value ? 'subtle' : 'outline'}
          size="sm"
          pressed={showGuides.value}
          aria-pressed={showGuides.value}
          onClick={() => {
            showGuides.value = !showGuides.value;
          }}
        >
          <SquareDashed className="h-3.5 w-3.5 shrink-0" />
          <span>Guias de margem</span>
        </Button>
      </div>
    </div>
  );
}
