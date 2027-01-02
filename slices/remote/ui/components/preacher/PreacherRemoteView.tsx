/**
 * @module slices/remote/ui/components/PreacherRemoteView
 * @description Endpoint Web do Pregador / Pastor (`/remote/preacher` - RF-26A, FEAT-018).
 */

import { ChevronLeft, ChevronRight, Timer, ArrowRight, AlertCircle } from '@ui/components/ui/icons';
import type { ActionCommand, ScreenState } from '@cordis/core';
import type { GlobalThemeConfig, ProjectorDisplayConfig } from '@slices/navigation/contracts/projector-contracts';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { BlurReveal, CollapsibleRegion } from '@ui/components/ui/motion/presence-primitives';
import { Surface } from '@ui/components/ui/surface';
import { usePreacherTimer } from '../../hooks/usePreacherTimer';
import { SlideStageCarousel } from './SlideStageCarousel';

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

function PreacherNextSlideCard({ nextLines }: { nextLines?: string[] }) {
  return (
    <Card variant="default" padding="md" gap="xs" className="flex flex-col">
      <div className="flex items-center gap-1.5 font-mono text-caption uppercase text-warning-foreground">
        <ArrowRight className="h-3.5 w-3.5" />
        <span>Próximo Slide</span>
      </div>
      <BlurReveal contentKey={nextLines?.join('|') ?? 'end'}>
        <div className="flex flex-col gap-1">
          {nextLines && nextLines.length > 0 ? (
            nextLines.map((line, index) => (
              <p key={`next-${index}`} className="text-sm font-medium leading-snug text-foreground-soft">
                {line}
              </p>
            ))
          ) : (
            <p className="text-xs italic text-subtle-foreground">Fim dos slides desta seção</p>
          )}
        </div>
      </BlurReveal>
    </Card>
  );
}

function PreacherTimerPill({ labelSeconds, isOvertime }: { labelSeconds: number; isOvertime: boolean }) {
  return (
    <Surface
      tone={isOvertime ? 'destructive' : 'transparent'}
      border={isOvertime ? 'destructive' : 'none'}
      radius="lg"
      padding="x-sm"
      gap="xs"
      mono
      motion={isOvertime ? 'pulse' : 'none'}
      className="flex shrink-0 items-center"
    >
      <Timer className={isOvertime ? 'h-3.5 w-3.5 text-destructive-foreground' : 'h-3.5 w-3.5 text-muted-foreground'} />
      <span className="text-base font-bold tabular-nums">{formatPreacherTimer(labelSeconds)}</span>
    </Surface>
  );
}

function PreacherOutputStatusBadges({ blackout, clearText }: { blackout: boolean; clearText: boolean }) {
  if (!blackout && !clearText) return null;
  return (
    <div className="flex flex-wrap gap-2 px-4 pt-3">
      {blackout && <Badge variant="destructive">TELÃO EM BLACKOUT</Badge>}
      {clearText && <Badge variant="warning">TEXTO OCULTO NO TELÃO</Badge>}
    </div>
  );
}

function PreacherFooterNav({
  slideIndex,
  totalSlides,
  dispatch,
}: {
  slideIndex: number;
  totalSlides: number;
  dispatch: (command: ActionCommand) => void;
}) {
  return (
    <Surface as="footer" tone="canvas" border="top" padding="md" gap="md" className="grid shrink-0 grid-cols-2">
      <Button variant="secondary" size="xl" disabled={slideIndex <= 0} onClick={() => dispatch({ type: 'NAV_PREV' })}>
        <ChevronLeft className="h-4 w-4" />
        <span>Slide Anterior</span>
      </Button>

      <Button
        variant="default"
        size="xl"
        disabled={totalSlides > 0 && slideIndex >= totalSlides - 1}
        onClick={() => dispatch({ type: 'NAV_NEXT' })}
      >
        <span>Próximo Slide</span>
        <ChevronRight className="h-4 w-4" />
      </Button>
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
  const hasActiveTimer = stageState.timer.isRunning || stageState.timer.startedAt !== null;
  const isOvertime = stageState.timer.isRunning && remainingSeconds < 0;
  const nextLines = foreground.nextSlideContent ?? slides[foreground.slideIndex + 1]?.content;

  return (
    <Surface tone="canvas" className="flex h-dvh w-full flex-col overflow-hidden select-none">
      <Surface
        as="header"
        tone="canvas"
        border="bottom"
        padding="x-md"
        gap="sm"
        className="flex min-h-14 shrink-0 items-center justify-between"
      >
        <div className="flex min-w-0 flex-col">
          <span className="max-w-48 truncate text-sm font-medium text-foreground-soft sm:max-w-md">
            {foreground.title || 'Telão Ativo'}
          </span>
          <span className="font-mono text-xs tabular-nums text-subtle-foreground">
            Slide {foreground.slideIndex + 1}/{Math.max(1, foreground.totalSlides)}
          </span>
        </div>

        {hasActiveTimer && <PreacherTimerPill labelSeconds={remainingSeconds} isOvertime={isOvertime} />}
      </Surface>

      <CollapsibleRegion isOpen={state.outputControl.blackout || state.outputControl.clearText}>
        <PreacherOutputStatusBadges blackout={state.outputControl.blackout} clearText={state.outputControl.clearText} />
      </CollapsibleRegion>

      <CollapsibleRegion isOpen={Boolean(stageState.pastorMessage)}>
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
      </CollapsibleRegion>

      <main className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overflow-x-hidden p-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-caption text-muted-foreground">
            <span className="font-mono uppercase">Slides</span>
            {foreground.reference && (
              <span className="max-w-44 truncate font-medium text-accent">{foreground.reference}</span>
            )}
          </div>
          <SlideStageCarousel
            state={state}
            stageState={stageState}
            projectorConfig={projectorConfig}
            globalTheme={globalTheme}
            dispatch={dispatch}
          />
        </div>

        <p className="text-center text-caption text-subtle-foreground">
          Arraste para inspecionar · Toque para projetar
        </p>
        <PreacherNextSlideCard nextLines={nextLines} />
      </main>

      <PreacherFooterNav slideIndex={foreground.slideIndex} totalSlides={foreground.totalSlides} dispatch={dispatch} />
    </Surface>
  );
}
