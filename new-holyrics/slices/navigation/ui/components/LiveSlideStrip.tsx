/**
 * @module slices/navigation/ui/components/LiveSlideStrip
 * @description Faixa inferior de miniaturas 16:9 espelhando exclusivamente o conteúdo Ao Vivo (desacoplada do Workspace).
 */

import { Minus, Plus } from 'lucide-react';
import type { ActionCommand, ScreenState } from '@lumen/core';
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
      <footer
        data-testid="live-slide-strip"
        data-mode="empty"
        className="flex h-7 shrink-0 items-center justify-between border-t border-zinc-800/80 bg-zinc-950 px-3 text-[11px] text-zinc-400 select-none"
      >
        <span>Nenhuma apresentação ao vivo — duplo clique em um item para projetar</span>
      </footer>
    );
  }

  const slides = resolveStripLiveSlides(state);
  const totalSlides = state.foreground.totalSlides > 0 ? state.foreground.totalSlides : slides.length;
  const effectiveConfig = mergeProjectorWithTheme(projectorConfig, globalTheme);
  const effectiveBackground = resolveEffectiveProjectionBackground(state.background, state.mode, globalTheme);
  const hasCoverFirst = hasCoverFirstSlide(slides);

  return (
    <footer
      data-testid="live-slide-strip"
      data-mode={state.mode}
      className="flex shrink-0 flex-col border-t border-zinc-800/80 bg-zinc-950 select-none"
    >
      <LiveSlideStripHeader
        title={state.foreground.title || 'Ao Vivo'}
        slideIndex={state.foreground.slideIndex}
        totalSlides={totalSlides}
        isMinimized={isMinimized}
        onPrev={() => dispatch({ type: 'NAV_PREV' })}
        onNext={() => dispatch({ type: 'NAV_NEXT' })}
        onClearScreen={() => dispatch({ type: 'CLEAR_SCREEN' })}
        onToggleMinimized={toggleMinimized}
      />

      {!isMinimized && (
        <div className="flex items-stretch overflow-hidden">
          <div className="flex w-8 shrink-0 flex-col items-center justify-center gap-1 border-r border-zinc-800/80 bg-zinc-950 p-1">
            <button
              type="button"
              onClick={zoomIn}
              disabled={!canZoomIn}
              aria-label="Aumentar zoom dos slides"
              title="Aumentar zoom dos slides"
              className="flex h-6 w-6 items-center justify-center rounded text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 transition disabled:opacity-35 disabled:cursor-not-allowed"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={zoomOut}
              disabled={!canZoomOut}
              aria-label="Diminuir zoom dos slides"
              title="Diminuir zoom dos slides"
              className="flex h-6 w-6 items-center justify-center rounded text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 transition disabled:opacity-35 disabled:cursor-not-allowed"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
          </div>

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
        </div>
      )}
    </footer>
  );
}
