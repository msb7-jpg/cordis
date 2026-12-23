/**
 * @module slices/remote/ui/components/SlideStageCarousel
 * @description Carrossel 16:9 com peek dos slides anterior/próximo e suporte a swipe horizontal para controles remotos móveis.
 */

import type { ActionCommand, ScreenState, SlideItem } from '@cordis/core';
import type { GlobalThemeConfig, ProjectorDisplayConfig } from '@slices/navigation/contracts/projector-contracts';
import { ProjectorScreen } from '@slices/navigation/ui/components/ProjectorScreen';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { Badge } from '@ui/components/ui/badge';
import { Card } from '@ui/components/ui/card';
import { Surface } from '@ui/components/ui/surface';
import { useSlideStageCarousel } from '../hooks/useSlideStageCarousel';

/**
 * Propriedades do carrossel horizontal 16:9 dos controles remotos.
 */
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

function AdjacentSlidePeekCard({
  slide,
  slideIndex,
  onSelect,
}: {
  slide: SlideItem;
  slideIndex: number;
  onSelect: () => void;
}) {
  return (
    <Card
      variant="default"
      padding="none"
      interactive
      onClick={onSelect}
      aria-label={`Ir para slide ${slideIndex + 1}`}
      className="relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden text-center"
    >
      {slide.imageUrl ? (
        <img
          src={slide.imageUrl}
          alt={`Prévia do slide ${slideIndex + 1}`}
          className="h-full w-full bg-scrim object-contain"
        />
      ) : (
        <div className="flex flex-col items-center justify-center gap-1 px-4">
          {slide.reference && <span className="font-mono text-2xs uppercase text-accent">{slide.reference}</span>}
          <p className="line-clamp-4 text-xs font-semibold leading-snug text-foreground-secondary">
            {slide.content.join(' ')}
          </p>
        </div>
      )}
      <Badge variant="default" size="xs" className="absolute top-2 left-2">
        Slide {slideIndex + 1}
      </Badge>
    </Card>
  );
}

/**
 * Exibe o palco 16:9 ao vivo com prévia lateral (peek) e swipe horizontal para navegar entre slides.
 */
export function SlideStageCarousel({
  state,
  stageState,
  projectorConfig,
  globalTheme,
  dispatch,
}: SlideStageCarouselProps) {
  const slides = state.foreground.slides ?? [];
  const activeSlideIndex = state.foreground.slideIndex;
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
                : 'w-[88%] shrink-0 snap-center scale-95 opacity-60 transition-transform duration-200'
            }
          >
            {isActive ? (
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
            ) : (
              <AdjacentSlidePeekCard slide={slide} slideIndex={index} onSelect={() => scrollToSlide(index)} />
            )}
          </div>
        );
      })}
    </div>
  );
}
