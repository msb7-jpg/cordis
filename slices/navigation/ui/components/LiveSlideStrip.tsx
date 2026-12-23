/**
 * @module slices/navigation/ui/components/LiveSlideStrip
 * @description Faixa inferior de miniaturas 16:9 espelhando exclusivamente o conteúdo Ao Vivo (desacoplada do Workspace).
 */

import type { ActionCommand, ScreenState } from '@cordis/core';
import { Surface } from '@ui/components/ui/surface';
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
import { useLiveSlideStrip } from '../hooks/useLiveSlideStrip';
import { LiveSlideStripHeader } from './LiveSlideStripHeader';
import { LiveSlideThumbCard } from './LiveSlideThumbCard';

/**
 * Propriedades do dock inferior de slides ao vivo.
 */
interface LiveSlideStripProps {
  state: ScreenState;
  projectorConfig?: ProjectorDisplayConfig;
  globalTheme?: GlobalThemeConfig | null;
  dispatch: (command: ActionCommand) => void;
}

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

  if (state.mode === 'EMPTY') {
    return (
      <Surface
        as="footer"
        tone="canvas"
        border="top"
        padding="px-sm"
        textSize="caption"
        textTone="muted"
        data-testid="live-slide-strip"
        data-mode="empty"
        className="flex h-7 shrink-0 items-center justify-between select-none"
      >
        <span>Nenhuma apresentação ao vivo — duplo clique em um item para projetar</span>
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
      tone="canvas"
      border="top"
      data-testid="live-slide-strip"
      data-mode={state.mode}
      className="flex shrink-0 flex-col select-none"
    >
      <LiveSlideStripHeader
        title={state.foreground.title || 'Ao Vivo'}
        slideIndex={state.foreground.slideIndex}
        totalSlides={totalSlides}
        isMinimized={isMinimized}
        canZoomIn={canZoomIn}
        canZoomOut={canZoomOut}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onPrev={() => dispatch({ type: 'NAV_PREV' })}
        onNext={() => dispatch({ type: 'NAV_NEXT' })}
        onClearScreen={() => dispatch({ type: 'CLEAR_SCREEN' })}
        onToggleMinimized={toggleMinimized}
      />

      {!isMinimized && (
        <div
          ref={scrollContainerRef}
          onWheel={handleHorizontalWheel}
          className="flex flex-1 min-w-0 items-center gap-2.5 overflow-x-auto p-2.5"
        >
          {slides.map((slide, slideIdx) => (
            <LiveSlideThumbCard
              key={`${state.activeItemId ?? 'live'}-${slideIdx}`}
              slide={slide}
              slideIndex={slideIdx}
              label={resolveLiveSlideBadgeLabel(slide, slideIdx, hasCoverFirst)}
              isActive={state.foreground.slideIndex === slideIdx}
              cardWidthPx={cardWidthPx}
              background={effectiveBackground}
              config={effectiveConfig}
              onSelect={index => dispatch({ type: 'NAV_GOTO', slideIndex: index })}
            />
          ))}
        </div>
      )}
    </Surface>
  );
}
