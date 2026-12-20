/**
 * @module slices/remote/ui/components/PreacherRemoteView
 * @description Endpoint Web do Pregador / Pastor (`/remote/preacher` - RF-26A, FEAT-018).
 */

import { ChevronLeft, ChevronRight, Timer, ArrowRight, AlertCircle } from 'lucide-react';
import type { ActionCommand, ScreenState, SlideItem } from '@lumen/core';
import type { GlobalThemeConfig, ProjectorDisplayConfig } from '@slices/navigation/contracts/projector-contracts';
import { ProjectorScreen } from '@slices/navigation/ui/components/ProjectorScreen';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { Surface } from '@ui/components/ui/surface';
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

function PreacherSlideCarousel({
  slides,
  activeSlideIndex,
  dispatch,
}: {
  slides: SlideItem[];
  activeSlideIndex: number;
  dispatch: (command: ActionCommand) => void;
}) {
  if (slides.length === 0) return null;

  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-mono text-caption uppercase text-muted-foreground">
        Slides ({activeSlideIndex + 1}/{slides.length})
      </span>
      <div className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-2">
        {slides.map((slide, idx) => {
          const isActive = activeSlideIndex === idx;
          return (
            <Card
              key={idx}
              variant={isActive ? 'positive' : 'default'}
              padding="sm"
              interactive
              onClick={() => dispatch({ type: 'NAV_GOTO', slideIndex: idx })}
              className="w-44 shrink-0 snap-center text-left"
            >
              <div className="mb-1 flex items-center justify-between text-2xs">
                <span className="font-semibold text-foreground-soft">Slide {idx + 1}</span>
                {isActive && (
                  <Badge variant="positive" size="xs">
                    AO VIVO
                  </Badge>
                )}
              </div>
              {slide.imageUrl ? (
                <img
                  src={slide.imageUrl}
                  alt={`Slide ${idx + 1}`}
                  className="aspect-video w-full rounded bg-scrim object-contain"
                />
              ) : (
                <p className="line-clamp-3 text-caption leading-snug text-foreground-secondary">
                  {slide.content.join(' ')}
                </p>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function PreacherNextSlideCard({ nextLines }: { nextLines?: string[] }) {
  return (
    <Card variant="default" padding="md" gap="xs" className="flex flex-col">
      <div className="flex items-center gap-1.5 font-mono text-caption uppercase text-warning-foreground">
        <ArrowRight className="h-3.5 w-3.5" />
        <span>Próximo Slide</span>
      </div>
      {nextLines && nextLines.length > 0 ? (
        nextLines.map((line, index) => (
          <p key={`next-${index}`} className="text-sm font-medium leading-snug text-foreground-soft">
            {line}
          </p>
        ))
      ) : (
        <p className="text-xs italic text-subtle-foreground">Fim dos slides desta seção</p>
      )}
    </Card>
  );
}

function PreacherTimerPill({ labelSeconds, isOvertime }: { labelSeconds: number; isOvertime: boolean }) {
  return (
    <Surface
      tone={isOvertime ? 'destructive' : 'base'}
      border={isOvertime ? 'destructive' : 'all'}
      radius="lg"
      padding="x-sm"
      gap="xs"
      mono
      motion={isOvertime ? 'pulse' : 'none'}
      className="flex shrink-0 items-center"
    >
      <Timer className="h-3.5 w-3.5 text-muted-foreground" />
      <span className="text-base font-bold tabular-nums">{formatPreacherTimer(labelSeconds)}</span>
    </Surface>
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
    <Surface tone="canvas" className="flex min-h-screen w-full flex-col select-none">
      <Surface
        as="header"
        tone="canvas"
        border="bottom"
        padding="x-md"
        gap="sm"
        className="flex items-center justify-between"
      >
        <div className="flex min-w-0 flex-col">
          <span className="max-w-48 truncate text-xs font-medium text-foreground-soft sm:max-w-md">
            {foreground.title || 'Telão Ativo'}
          </span>
          <span className="font-mono text-2xs tabular-nums text-subtle-foreground">
            Slide {foreground.slideIndex + 1}/{Math.max(1, foreground.totalSlides)}
          </span>
        </div>

        <PreacherTimerPill labelSeconds={remainingSeconds} isOvertime={isOvertime} />
      </Surface>

      {stageState.pastorMessage && (
        <Surface
          tone="warning"
          border="warning"
          padding="x-md"
          gap="sm"
          textSize="sm"
          weight="semibold"
          className="flex items-center"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{stageState.pastorMessage.message}</span>
        </Surface>
      )}

      <main className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-caption text-muted-foreground">
            <span className="font-mono uppercase">Preview do Telão (16:9)</span>
            {foreground.reference && (
              <span className="max-w-44 truncate font-medium text-accent">{foreground.reference}</span>
            )}
          </div>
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
        </div>

        <PreacherSlideCarousel slides={slides} activeSlideIndex={foreground.slideIndex} dispatch={dispatch} />
        <PreacherNextSlideCard nextLines={nextLines} />
      </main>

      <Surface as="footer" tone="canvas" border="top" padding="md" gap="md" className="grid grid-cols-2">
        <Button variant="secondary" size="xl" onClick={() => dispatch({ type: 'NAV_PREV' })}>
          <ChevronLeft className="h-4 w-4" />
          <span>Slide Anterior</span>
        </Button>

        <Button variant="default" size="xl" onClick={() => dispatch({ type: 'NAV_NEXT' })}>
          <span>Próximo Slide</span>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </Surface>
    </Surface>
  );
}
