/**
 * @module slices/remote/ui/components/PreacherRemoteView
 * @description Endpoint Web do Pregador / Pastor (`/remote/preacher` - RF-26A, FEAT-018).
 * Alinhado visualmente ao console móvel do operador: preview 16:9 ao vivo, carrossel horizontal de slides,
 * cronômetro sincronizado e controles táteis de navegação.
 */

import { ChevronLeft, ChevronRight, Timer, ArrowRight, AlertCircle } from 'lucide-react';
import type { ActionCommand, ScreenState, SlideItem } from '@lumen/core';
import type { GlobalThemeConfig, ProjectorDisplayConfig } from '@slices/navigation/contracts/projector-contracts';
import { ProjectorScreen } from '@slices/navigation/ui/components/ProjectorScreen';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { Button } from '@ui/components/ui/button';
import { usePreacherTimer } from '../hooks/usePreacherTimer';

interface PreacherRemoteViewProps {
  state: ScreenState;
  stageState: LiveStageState;
  projectorConfig?: ProjectorDisplayConfig;
  globalTheme?: GlobalThemeConfig;
  dispatch: (command: ActionCommand) => void;
}

function formatPreacherTimer(rawSeconds: number): string {
  const isNegative = rawSeconds < 0;
  const absSeconds = Math.abs(Math.floor(rawSeconds));
  const minutes = Math.floor(absSeconds / 60);
  const seconds = absSeconds % 60;
  return `${isNegative ? '-' : ''}${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

interface PreacherSlideCarouselProps {
  slides: SlideItem[];
  activeSlideIndex: number;
  dispatch: (command: ActionCommand) => void;
}

function PreacherSlideCarousel({ slides, activeSlideIndex, dispatch }: PreacherSlideCarouselProps) {
  if (slides.length === 0) return null;

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[11px] font-mono text-zinc-400 uppercase">
        Slides ({activeSlideIndex + 1}/{slides.length})
      </span>
      <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory pb-2">
        {slides.map((slide, idx) => {
          const isActive = activeSlideIndex === idx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => dispatch({ type: 'NAV_GOTO', slideIndex: idx })}
              className={`snap-center shrink-0 w-44 rounded-lg border p-2.5 text-left transition ${
                isActive
                  ? 'border-emerald-500/70 bg-emerald-950/25 ring-1 ring-emerald-500/40'
                  : 'border-zinc-800 bg-zinc-900 hover:bg-zinc-800'
              }`}
            >
              <div className="mb-1 flex items-center justify-between text-[10px]">
                <span className="font-semibold text-zinc-300">Slide {idx + 1}</span>
                {isActive && (
                  <span className="rounded bg-emerald-500/20 px-1 text-[9px] font-bold text-emerald-300">AO VIVO</span>
                )}
              </div>
              {slide.imageUrl ? (
                <img
                  src={slide.imageUrl}
                  alt={`Slide ${idx + 1}`}
                  className="aspect-video w-full rounded bg-black object-contain"
                />
              ) : (
                <p className="line-clamp-3 text-[11px] text-zinc-200 leading-snug">{slide.content.join(' ')}</p>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function PreacherNextSlideCard({ nextLines }: { nextLines?: string[] }) {
  return (
    <div className="flex flex-col rounded-xl border border-zinc-800/80 bg-zinc-900/70 p-3.5">
      <div className="mb-1 flex items-center gap-1.5 text-[11px] font-mono text-amber-400 uppercase">
        <ArrowRight className="h-3.5 w-3.5" />
        <span>Próximo Slide</span>
      </div>
      {nextLines && nextLines.length > 0 ? (
        nextLines.map((line, index) => (
          <p key={`next-${index}`} className="text-sm font-medium text-zinc-300 leading-snug">
            {line}
          </p>
        ))
      ) : (
        <p className="text-xs text-zinc-500 italic">Fim dos slides desta seção</p>
      )}
    </div>
  );
}

/**
 * Interface Web do Púlpito do Pregador (`/remote/preacher`).
 */
export function PreacherRemoteView({
  state,
  stageState,
  projectorConfig,
  globalTheme,
  dispatch,
}: PreacherRemoteViewProps) {
  const remainingSeconds = usePreacherTimer(stageState.timer);

  const { foreground } = state;
  const slides = foreground.slides ?? [];
  const isOvertime = stageState.timer.isRunning && remainingSeconds < 0;
  const nextLines = foreground.nextSlideContent ?? slides[foreground.slideIndex + 1]?.content;

  return (
    <div className="flex min-h-screen w-full flex-col bg-zinc-950 text-zinc-100 select-none">
      <header className="flex items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-950 px-4 py-3">
        <div className="flex flex-col min-w-0">
          <span className="text-xs font-medium text-zinc-300 truncate max-w-[190px] sm:max-w-md">
            {foreground.title || 'Telão Ativo'}
          </span>
          <span className="tabular-nums font-mono text-[10px] text-zinc-500">
            Slide {foreground.slideIndex + 1}/{Math.max(1, foreground.totalSlides)}
          </span>
        </div>

        <div
          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono shrink-0 ${
            isOvertime
              ? 'border-red-500/50 bg-red-500/20 text-red-300 animate-pulse'
              : 'border-zinc-800 bg-zinc-900 text-zinc-200'
          }`}
        >
          <Timer className="h-3.5 w-3.5 text-zinc-400" />
          <span className="text-base font-bold tabular-nums">{formatPreacherTimer(remainingSeconds)}</span>
        </div>
      </header>

      {stageState.pastorMessage && (
        <div className="flex items-center gap-2 border-b border-amber-500/40 bg-amber-500/15 px-4 py-2.5 text-sm font-semibold text-amber-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{stageState.pastorMessage.message}</span>
        </div>
      )}

      <main className="flex flex-1 flex-col gap-4 p-4 overflow-y-auto">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[11px] text-zinc-400">
            <span className="font-mono uppercase">Preview do Telão (16:9)</span>
            {foreground.reference && (
              <span className="truncate max-w-[180px] text-sky-400 font-medium">{foreground.reference}</span>
            )}
          </div>
          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-zinc-800 bg-black shadow-2xl shadow-black/90">
            <ProjectorScreen
              state={state}
              stageState={stageState}
              config={projectorConfig}
              globalTheme={globalTheme}
              isPreview={true}
            />
          </div>
        </div>

        <PreacherSlideCarousel slides={slides} activeSlideIndex={foreground.slideIndex} dispatch={dispatch} />
        <PreacherNextSlideCard nextLines={nextLines} />
      </main>

      <footer className="grid grid-cols-2 gap-3 border-t border-zinc-800 bg-zinc-950 p-4">
        <Button
          variant="secondary"
          size="lg"
          className="h-12 text-sm font-semibold"
          onClick={() => dispatch({ type: 'NAV_PREV' })}
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Slide Anterior</span>
        </Button>

        <Button
          variant="default"
          size="lg"
          className="h-12 text-sm font-semibold"
          onClick={() => dispatch({ type: 'NAV_NEXT' })}
        >
          <span>Próximo Slide</span>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </footer>
    </div>
  );
}
