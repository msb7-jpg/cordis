/**
 * @module slices/remote/ui/components/SlideStageCarousel
 * @description Carrossel 16:9 unificado com arte real em todos os slides e swipe horizontal para controles remotos móveis.
 */

import type { ActionCommand, ScreenState, SlideItem } from '@cordis/core';
import {
  DEFAULT_PROJECTOR_CONFIG,
  resolveEffectiveProjectionBackground,
  type GlobalThemeConfig,
  type ProjectorDisplayConfig,
} from '@slices/navigation/contracts/projector-contracts';
import { ProjectorScreen } from '@slices/navigation/ui/components/ProjectorScreen';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { Surface } from '@ui/components/ui/surface';
import { useSlideStageCarousel } from '../hooks/useSlideStageCarousel';
import { AdjacentSlidePeekCard } from './AdjacentSlidePeekCard';

/** Propriedades do carrossel horizontal 16:9 dos controles remotos. */
interface SlideStageCarouselProps {
  state: ScreenState;
  stageState?: LiveStageState;
  projectorConfig?: ProjectorDisplayConfig;
  globalTheme?: GlobalThemeConfig;
  dispatch: (command: ActionCommand) => void;
}

function shouldUseSinglePreview(state: ScreenState, slides: SlideItem[]): boolean {
  return slides.length <= 1 || state.mode === 'EMPTY' || state.mode === 'MEDIA' || state.mode === 'COUNTDOWN';
}

/**
 * Exibe o palco 16:9 ao vivo com prévia lateral (peek) exibindo a arte real de cada slide.
 */
export function SlideStageCarousel({
  state,
  stageState,
  projectorConfig = DEFAULT_PROJECTOR_CONFIG,
  globalTheme,
  dispatch,
}: SlideStageCarouselProps) {
  const slides = state.foreground.slides ?? [];
  const activeSlideIndex = state.foreground.slideIndex;
  const effectiveBackground = resolveEffectiveProjectionBackground(state.background, state.mode, globalTheme ?? null);
  const { carouselRef, handleScroll, scrollToSlide } = useSlideStageCarousel({
    slideCount: slides.length,
    activeSlideIndex,
    dispatch,
  });

  if (shouldUseSinglePreview(state, slides)) {
    return (
      <Surface
        tone="canvas"
        border="all"
        radius="xl"
        shadow="2xl"
        overflow="hidden"
        className="relative aspect-video w-full"
      >
        <ProjectorScreen
          state={state}
          stageState={stageState}
          config={projectorConfig}
          globalTheme={globalTheme}
          isPreview={true}
        />
      </Surface>
    );
  }

  return (
    <div
      ref={carouselRef}
      onScroll={handleScroll}
      data-testid="remote-slide-stage-carousel"
      className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-6 pb-1"
    >
      {slides.map((slide, index) => {
        const isActive = index === activeSlideIndex;
        return (
          <div
            key={`${state.activeItemId ?? 'slide'}-${index}`}
            data-active={isActive ? 'true' : 'false'}
            className={
              isActive
                ? 'w-[88%] shrink-0 snap-center transition-transform duration-200'
                : 'w-[88%] shrink-0 snap-center scale-95 opacity-70 transition-transform duration-200'
            }
          >
            {isActive ? (
              <Surface
                tone="canvas"
                border="positive"
                radius="xl"
                shadow="2xl"
                overflow="hidden"
                className="relative aspect-video w-full"
              >
                <ProjectorScreen
                  state={state}
                  stageState={stageState}
                  config={projectorConfig}
                  globalTheme={globalTheme}
                  isPreview={true}
                />
              </Surface>
            ) : (
              <AdjacentSlidePeekCard
                slide={slide}
                slideIndex={index}
                background={effectiveBackground}
                onSelect={() => scrollToSlide(index)}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
