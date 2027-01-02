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
import { PreviewAmbientGlow } from '@slices/navigation/ui/components/projector/PreviewAmbientGlow';
import { ProjectorScreen } from '@slices/navigation/ui/components/projector/ProjectorScreen';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { Surface } from '@ui/components/ui/surface';
import { useFrozenSlideTracker } from '@slices/navigation/ui/hooks/useFrozenSlideTracker';
import { useSlideHoldPreview } from '../../hooks/useSlideHoldPreview';
import { useSlideStageCarousel } from '../../hooks/useSlideStageCarousel';
import { AdjacentSlidePeekCard } from './AdjacentSlidePeekCard';
import { SlideHoldLightbox } from './SlideHoldLightbox';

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
  const { frozenSlideIndex } = useFrozenSlideTracker(state);
  const effectiveBackground = resolveEffectiveProjectionBackground(state.background, state.mode, globalTheme ?? null);
  const { carouselRef, handleScroll, scrollToSlide } = useSlideStageCarousel({
    slideCount: slides.length,
    activeSlideIndex,
    dispatch,
  });
  const { heldSlide, getHoldHandlers, closeHoldPreview, wasHoldTriggered } = useSlideHoldPreview();

  if (shouldUseSinglePreview(state, slides)) {
    const singleSlide: SlideItem = slides[0] ?? { content: state.foreground.title ? [state.foreground.title] : [] };
    const singleOrigin = '[data-remote-slide-origin="single"]';
    return (
      <div className="relative p-2">
        <PreviewAmbientGlow state={state} globalTheme={globalTheme} />
        <div
          data-remote-slide-origin="single"
          {...getHoldHandlers({ slide: singleSlide, index: 0, isActive: true, originSelector: singleOrigin })}
        >
          <Surface
            tone="canvas"
            border="strong"
            radius="xl"
            shadow="2xl"
            overflow="hidden"
            className="relative z-10 aspect-video w-full"
          >
            <ProjectorScreen
              state={state}
              stageState={stageState}
              config={projectorConfig}
              globalTheme={globalTheme}
              isPreview={true}
              disableMediaTelemetry
            />
          </Surface>
        </div>
        <SlideHoldLightbox
          target={heldSlide}
          state={state}
          stageState={stageState}
          projectorConfig={projectorConfig}
          globalTheme={globalTheme}
          background={effectiveBackground}
          onClose={closeHoldPreview}
        />
      </div>
    );
  }

  return (
    <>
      <div
        ref={carouselRef}
        onScroll={handleScroll}
        data-testid="remote-slide-stage-carousel"
        className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-6 py-2"
      >
        {slides.map((slide, index) => {
          const isActive = index === activeSlideIndex;
          const isFrozen = frozenSlideIndex === index;
          const originSelector = `[data-remote-slide-origin="${index}"]`;
          const activeCardState = isFrozen
            ? state
            : { ...state, outputControl: { ...state.outputControl, freeze: false } };
          return (
            <div
              key={`${state.activeItemId ?? 'slide'}-${index}`}
              data-active={isActive ? 'true' : 'false'}
              data-frozen={isFrozen ? 'true' : 'false'}
              data-remote-slide-origin={String(index)}
              {...getHoldHandlers({ slide, index, isActive, originSelector })}
              className={
                isActive
                  ? 'relative w-[88%] shrink-0 snap-center transition duration-200 ease-out'
                  : isFrozen
                    ? 'w-[88%] shrink-0 snap-center scale-95 opacity-100 transition duration-200 ease-out'
                    : 'w-[88%] shrink-0 snap-center scale-95 opacity-60 transition duration-200 ease-out'
              }
            >
              {isActive ? (
                <>
                  <PreviewAmbientGlow state={state} globalTheme={globalTheme} />
                  <Surface
                    tone="canvas"
                    border="positive"
                    radius="xl"
                    shadow="2xl"
                    overflow="hidden"
                    className="relative z-10 aspect-video w-full"
                  >
                    <ProjectorScreen
                      state={activeCardState}
                      stageState={stageState}
                      config={projectorConfig}
                      globalTheme={globalTheme}
                      isPreview={true}
                      disableMediaTelemetry
                    />
                  </Surface>
                </>
              ) : (
                <AdjacentSlidePeekCard
                  slide={slide}
                  slideIndex={index}
                  state={state}
                  projectorConfig={projectorConfig}
                  globalTheme={globalTheme}
                  isFrozen={isFrozen}
                  background={effectiveBackground}
                  onSelect={() => {
                    if (wasHoldTriggered()) return;
                    scrollToSlide(index);
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
      <SlideHoldLightbox
        target={heldSlide}
        state={
          heldSlide && heldSlide.isActive && frozenSlideIndex !== heldSlide.index
            ? { ...state, outputControl: { ...state.outputControl, freeze: false } }
            : state
        }
        stageState={stageState}
        projectorConfig={projectorConfig}
        globalTheme={globalTheme}
        background={effectiveBackground}
        onClose={closeHoldPreview}
      />
    </>
  );
}
