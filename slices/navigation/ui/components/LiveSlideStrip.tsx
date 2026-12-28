/**
 * @module slices/navigation/ui/components/LiveSlideStrip
 * @description Faixa inferior de miniaturas 16:9 espelhando exclusivamente o conteúdo Ao Vivo (desacoplada do Workspace).
 */

import type { ActionCommand, ScreenState } from '@cordis/core';
import { CollapsibleRegion } from '@ui/components/ui/motion/presence-primitives';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { Surface } from '@ui/components/ui/surface';
import { tourStore } from '@ui/core/tour/tour-store';
import {
  DEFAULT_PROJECTOR_CONFIG,
  mergeProjectorWithTheme,
  resolveEffectiveProjectionBackground,
  type GlobalThemeConfig,
  type ProjectorDisplayConfig,
} from '../../contracts/projector-contracts';
import {
  hasCoverFirstSlide,
  resolveLiveSlideBadgeLabel,
  resolveStripLiveSlides,
} from '../hooks/live-slide-strip-helpers';
import { useFrozenSlideTracker } from '../hooks/useFrozenSlideTracker';
import { useLiveSlideStrip } from '../hooks/useLiveSlideStrip';
import { LiveSlideStripHeader } from './LiveSlideStripHeader';
import { LiveSlideThumbCard } from './LiveSlideThumbCard';
import { OutputControlsToolbar } from './OutputControlsToolbar';
import { TourSampleLiveStrip } from './TourSampleLiveStrip';

/**
 * Propriedades do dock inferior de slides ao vivo.
 */
interface LiveSlideStripProps {
  state: ScreenState;
  projectorConfig?: ProjectorDisplayConfig;
  globalTheme?: GlobalThemeConfig | null;
  dispatch: (command: ActionCommand) => void;
}

const LIVE_SLIDE_TOUR_STEP_ID = 'live-slide-strip' as const;

/**
 * Renderiza a faixa inferior de slides ao vivo com recolhimento automático em modo `EMPTY`.
 */
export function LiveSlideStrip({
  state,
  projectorConfig = DEFAULT_PROJECTOR_CONFIG,
  globalTheme = null,
  dispatch,
}: LiveSlideStripProps) {
  const {
    isMinimized,
    cardWidthPx,
    canZoomIn,
    canZoomOut,
    zoomIn,
    zoomOut,
    toggleMinimized,
    scrollContainerRef,
    handleHorizontalWheel,
  } = useLiveSlideStrip(state);
  const { frozenSlideIndex } = useFrozenSlideTracker(state);

  const isTourLiveStepActive =
    tourStore.isOpen.value && (tourStore.currentStep.value?.id as string | undefined) === LIVE_SLIDE_TOUR_STEP_ID;

  if (isTourLiveStepActive) {
    return (
      <TourSampleLiveStrip
        state={state}
        projectorConfig={projectorConfig}
        globalTheme={globalTheme}
        dispatch={dispatch}
      />
    );
  }

  if (state.mode === 'EMPTY') {
    return (
      <Surface
        as="footer"
        tone="glass-canvas"
        glass="xl"
        border="top"
        padding="px-sm"
        gap="sm"
        textSize="caption"
        textTone="muted"
        data-testid="live-slide-strip"
        data-tour="live-slide-strip"
        data-mode="empty"
        className="grid h-11 shrink-0 grid-cols-[1fr_auto_1fr] items-center select-none"
      >
        <span className="truncate">Nenhuma apresentação ao vivo — duplo clique em um item para projetar</span>
        <OutputControlsToolbar
          outputControl={state.outputControl}
          onToggleOutputControl={target => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target })}
        />
        <span />
      </Surface>
    );
  }

  const slides = resolveStripLiveSlides(state);
  const totalSlides = state.foreground.totalSlides > 0 ? state.foreground.totalSlides : slides.length;
  const effectiveConfig = mergeProjectorWithTheme(projectorConfig, globalTheme);
  const effectiveBackground = resolveEffectiveProjectionBackground(state.background, state.mode, globalTheme);
  const hasCoverFirst = hasCoverFirstSlide(slides);

  return (
    <Surface
      as="footer"
      tone="glass-canvas"
      glass="xl"
      border="top"
      data-testid="live-slide-strip"
      data-tour="live-slide-strip"
      data-mode={state.mode}
      className="flex shrink-0 flex-col select-none"
    >
      <LiveSlideStripHeader
        state={{
          title: state.foreground.title || 'Ao Vivo',
          slideIndex: state.foreground.slideIndex,
          totalSlides,
          isMinimized,
          canZoomIn,
          canZoomOut,
          outputControl: state.outputControl,
        }}
        actions={{
          onZoomIn: zoomIn,
          onZoomOut: zoomOut,
          onPrev: () => dispatch({ type: 'NAV_PREV' }),
          onNext: () => dispatch({ type: 'NAV_NEXT' }),
          onClearScreen: () => dispatch({ type: 'CLEAR_SCREEN' }),
          onToggleMinimized: toggleMinimized,
          onToggleOutputControl: target => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target }),
        }}
      />

      <CollapsibleRegion isOpen={!isMinimized}>
        <ScrollArea
          orientation="horizontal"
          viewportRef={scrollContainerRef}
          onWheel={handleHorizontalWheel}
          className="min-w-0 flex-1"
        >
          <div className="flex min-w-max items-center gap-4 scroll-px-7 px-7 pt-6 pb-4">
            {slides.map((slide, slideIdx) => (
              <LiveSlideThumbCard
                key={`${state.activeItemId ?? 'live'}-${slideIdx}`}
                slide={slide}
                slideIndex={slideIdx}
                mode={state.mode}
                title={state.foreground.title}
                label={resolveLiveSlideBadgeLabel(slide, slideIdx, hasCoverFirst)}
                isActive={state.foreground.slideIndex === slideIdx}
                isFrozen={frozenSlideIndex === slideIdx}
                cardWidthPx={cardWidthPx}
                background={effectiveBackground}
                config={effectiveConfig}
                onSelect={index => dispatch({ type: 'NAV_GOTO', slideIndex: index })}
              />
            ))}
          </div>
        </ScrollArea>
      </CollapsibleRegion>
    </Surface>
  );
}
