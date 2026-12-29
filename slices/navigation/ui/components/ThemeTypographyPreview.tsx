/**
 * @module slices/navigation/ui/components/ThemeTypographyPreview
 * @description Prévia 16:9 fiel do texto de projeção em tempo real para a aba Tipografia do Tema Global.
 */

import { INITIAL_SCREEN_STATE, type ScreenState } from '@cordis/core';
import { AspectFitFrame } from '@ui/components/ui/aspect-fit-frame';
import { Label } from '@ui/components/ui/label';
import { Surface } from '@ui/components/ui/surface';
import type { GlobalThemeConfig } from '../../contracts/projector-contracts';
import { ProjectorScreen } from './ProjectorScreen';

/** Propriedades da prévia de tipografia do Tema Global. */
interface ThemeTypographyPreviewProps {
  draft: GlobalThemeConfig;
}

const PREVIEW_SAMPLE_LINES = ['Grandioso és Tu, meu Deus', 'Em todo o tempo fiel'] as const;

/**
 * Renderiza o `ProjectorScreen` real em escala 16:9 refletindo o rascunho de tipografia e fundo do Tema Global.
 */
export function ThemeTypographyPreview({ draft }: ThemeTypographyPreviewProps) {
  const background =
    draft.defaultBackground.type === 'none'
      ? INITIAL_SCREEN_STATE.background
      : { ...draft.defaultBackground, type: draft.defaultBackground.type };

  const previewState: ScreenState = {
    ...INITIAL_SCREEN_STATE,
    mode: 'SONG',
    background,
    foreground: {
      ...INITIAL_SCREEN_STATE.foreground,
      title: 'Prévia do Tema',
      content: [...PREVIEW_SAMPLE_LINES],
      slideIndex: 0,
      totalSlides: 1,
    },
  };

  return (
    <div className="flex flex-col gap-2" data-testid="theme-typography-preview">
      <div className="flex items-center justify-between">
        <Label size="caption" tone="muted" uppercase>
          Prévia da Projeção
        </Label>
        <span className="font-mono text-2xs text-subtle-foreground">16:9</span>
      </div>
      <Surface tone="well" border="all" radius="lg" padding="xs" overflow="hidden" className="flex justify-center">
        <div className="aspect-video w-full max-w-md">
          <AspectFitFrame ratio="16/9" className="h-full w-full">
            <ProjectorScreen state={previewState} globalTheme={draft} isPreview />
          </AspectFitFrame>
        </div>
      </Surface>
    </div>
  );
}
