/**
 * @module slices/navigation/ui/components/ThemeTransitionPreviewStage
 * @description Palco 16:9 escalado com fundo/tipografia ativos do rascunho para testar transições de texto e mídia.
 */

import { INITIAL_SCREEN_STATE, type BackgroundLayer, type ForegroundLayer, type ScreenState } from '@cordis/core';
import type { CSSProperties } from 'react';
import { extractMediaIdFromSrc, getMediaStreamUrl, getMediaThumbUrl } from '@slices/media/ui/services/media-urls';
import { Label } from '@ui/components/ui/label';
import { SlideTransitionStage, type SlideTransitionPreset } from '@ui/components/ui/motion/slide-transition-stage';
import { Surface } from '@ui/components/ui/surface';
import {
  DEFAULT_PROJECTOR_CONFIG,
  mergeProjectorWithTheme,
  type GlobalThemeConfig,
} from '../../contracts/projector-contracts';
import { useProjectorPreview } from '../hooks/useProjectorPreview';
import { ForegroundTextDisplay } from './ForegroundTextDisplay';

/**
 * Propriedades do palco de prévia 16:9 para teste de transições.
 */
interface ThemeTransitionPreviewStageProps {
  draft: GlobalThemeConfig;
  previewProfile: 'TEXT' | 'MEDIA';
  previewSlide: number;
  activePreset: SlideTransitionPreset;
  activeDuration: number;
}

const TEXT_SAMPLES: readonly ForegroundLayer[] = [
  {
    ...INITIAL_SCREEN_STATE.foreground,
    title: 'Prévia de Louvor',
    content: ['Santo é o Senhor dos Exércitos', 'Digno de toda honra e louvor'],
    slideIndex: 0,
    totalSlides: 2,
  },
  {
    ...INITIAL_SCREEN_STATE.foreground,
    title: 'Prévia de Louvor',
    content: ['Toda a terra está cheia da Tua glória', 'Para todo o sempre, amém'],
    slideIndex: 1,
    totalSlides: 2,
  },
];

const SAMPLE_PREVIEW_STATE: ScreenState = {
  ...INITIAL_SCREEN_STATE,
  mode: 'SONG',
};

function TransitionStageBackground({ background }: { background: BackgroundLayer }) {
  if (background.type === 'image') {
    const mediaId = extractMediaIdFromSrc(background.source);
    const src = mediaId ? getMediaThumbUrl(mediaId) : background.source;
    return <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" />;
  }
  if (background.type === 'video') {
    const mediaId = extractMediaIdFromSrc(background.source);
    const src = mediaId ? getMediaStreamUrl(mediaId) : background.source;
    return <video src={src} autoPlay loop muted playsInline className="absolute inset-0 h-full w-full object-cover" />;
  }
  return (
    <div
      className="projector-color-backdrop absolute inset-0"
      style={{ '--bg-color': background.source } as CSSProperties}
    />
  );
}

/**
 * Renderiza o palco 16:9 escalado com fundo/tipografia do Tema Global para prévia imediata de transições.
 */
export function ThemeTransitionPreviewStage({
  draft,
  previewProfile,
  previewSlide,
  activePreset,
  activeDuration,
}: ThemeTransitionPreviewStageProps) {
  const effectiveConfig = mergeProjectorWithTheme(DEFAULT_PROJECTOR_CONFIG, draft);
  const { previewWrapperRef, previewScale } = useProjectorPreview(
    SAMPLE_PREVIEW_STATE,
    true,
    effectiveConfig.resolution.width,
  );
  const activeBackground: BackgroundLayer =
    draft.defaultBackground.type === 'none'
      ? INITIAL_SCREEN_STATE.background
      : { ...draft.defaultBackground, type: draft.defaultBackground.type };
  const sampleForeground = TEXT_SAMPLES[previewSlide] ?? TEXT_SAMPLES[0]!;

  return (
    <Surface tone="canvas" padding="md" gap="md" className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <div className="flex items-center justify-between">
        <Label uppercase tone="muted" size="caption">
          Prévia · {previewProfile === 'TEXT' ? 'Letras, Bíblia & Texto' : 'PPTX, PDF & Imagens'}
        </Label>
        <span className="font-mono text-2xs text-subtle-foreground">
          16:9 · {activePreset} ({activeDuration} ms)
        </span>
      </div>

      <div className="flex min-h-0 min-w-0 flex-1 items-center justify-center">
        <Surface
          ref={previewWrapperRef}
          tone="well"
          border="all"
          radius="lg"
          overflow="hidden"
          className="relative aspect-video max-h-full w-full max-w-full"
        >
          {previewProfile === 'TEXT' ? (
            <>
              <TransitionStageBackground background={activeBackground} />
              <div className="projector-legibility-scrim pointer-events-none absolute inset-0 z-10" />
              <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
                <SlideTransitionStage
                  contentKey={`TEXT:${previewSlide}`}
                  preset={activePreset}
                  durationMs={activeDuration}
                  direction={previewSlide === 1 ? 1 : -1}
                >
                  <div className="projector-scaled-stage" style={{ '--preview-scale': previewScale } as CSSProperties}>
                    <ForegroundTextDisplay
                      foreground={sampleForeground}
                      mode="SONG"
                      config={effectiveConfig}
                      isPreview={false}
                    />
                  </div>
                </SlideTransitionStage>
              </div>
            </>
          ) : (
            <SlideTransitionStage
              contentKey={`MEDIA:${previewSlide}`}
              preset={activePreset}
              durationMs={activeDuration}
              direction={previewSlide === 1 ? 1 : -1}
            >
              <Surface
                tone={previewSlide === 0 ? 'canvas' : 'elevated'}
                className="relative flex h-full w-full items-center justify-center overflow-hidden"
              >
                {previewSlide === 0 && <TransitionStageBackground background={activeBackground} />}
                <div className="relative z-10 flex flex-col items-center gap-1.5 px-8 text-center">
                  <span className="font-mono text-2xs uppercase tracking-widest text-muted-foreground">
                    Slide {previewSlide + 1} de 2
                  </span>
                  <span className="text-base font-semibold text-foreground-strong">
                    {previewSlide === 0 ? 'Culto de Celebração' : 'Anúncios & Próximos Passos'}
                  </span>
                </div>
              </Surface>
            </SlideTransitionStage>
          )}
        </Surface>
      </div>
    </Surface>
  );
}
