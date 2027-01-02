/**
 * @module slices/stage/ui/components/StageView
 * @description Monitor de Retorno de Palco (`/stage` - RF-02, RF-25).
 */

import { ArrowRight, AlertCircle } from '@ui/components/ui/icons';
import type { ScreenState } from '@cordis/core';
import { Badge } from '@ui/components/ui/badge';
import { PresencePanel, RetainedOverlay } from '@ui/components/ui/motion/presence-primitives';
import { Surface, type SurfaceProps } from '@ui/components/ui/surface';
import type { LiveStageState, PastorMessage } from '../../../contracts/stage-contracts';
import { useStageClock } from '../../hooks/useStageClock';
import { StageHeader } from './StageHeader';

/** Propriedades do Monitor de Retorno de Palco (`/stage`). */
interface StageViewProps {
  state: ScreenState;
  stageState: LiveStageState;
}

const PASTOR_BANNER_TONE: Record<PastorMessage['level'], SurfaceProps['tone']> = {
  urgent: 'destructive',
  warning: 'warning',
  info: 'accent',
};

const PASTOR_BANNER_BORDER: Record<PastorMessage['level'], SurfaceProps['border']> = {
  urgent: 'destructive',
  warning: 'warning',
  info: 'accent',
};

function StageNextSlideBody({
  nextLines,
  isLastSlide,
  transformCase,
}: {
  nextLines?: string[];
  isLastSlide: boolean;
  transformCase: (line: string) => string;
}) {
  if (nextLines && nextLines.length > 0) {
    return (
      <>
        {nextLines.map((line, index) => (
          <p
            key={`next-${index}`}
            className="text-2xl font-semibold leading-relaxed tracking-tight text-foreground-soft"
          >
            {transformCase(line)}
          </p>
        ))}
      </>
    );
  }
  if (isLastSlide) {
    return <p className="font-mono text-xl font-semibold text-warning-foreground">— FIM DA MÚSICA / APRESENTAÇÃO —</p>;
  }
  return <p className="text-base italic text-subtle-foreground">Aguardando próximo slide...</p>;
}

function StageCurrentSlideBody({ lines, transformCase }: { lines: string[]; transformCase: (line: string) => string }) {
  if (lines.length === 0) {
    return <p className="text-2xl font-medium italic text-subtle-foreground">Nenhum texto em exibição no momento</p>;
  }
  return (
    <>
      {lines.map((line, index) => (
        <p key={`${line}-${index}`} className="text-4xl font-bold leading-snug tracking-tight text-foreground-strong">
          {transformCase(line)}
        </p>
      ))}
    </>
  );
}

function StagePastorBanner({ message }: { message: PastorMessage | null }) {
  return (
    <RetainedOverlay item={message} getKey={item => `${item.level}-${item.message}`} anchor="top" className="shrink-0">
      {activeMessage => (
        <Surface
          tone={PASTOR_BANNER_TONE[activeMessage.level]}
          border={PASTOR_BANNER_BORDER[activeMessage.level]}
          padding="x-lg"
          gap="md"
          textSize="xl"
          weight="bold"
          className="flex items-center justify-center"
        >
          <AlertCircle className="h-6 w-6 shrink-0" />
          <span>RECADO DA CABINE: {activeMessage.message}</span>
        </Surface>
      )}
    </RetainedOverlay>
  );
}

interface StageSlidePanelsProps {
  foreground: ScreenState['foreground'];
  uppercaseMode: boolean;
}

function StageSlidePanels({ foreground, uppercaseMode }: StageSlidePanelsProps) {
  const currentLines = foreground.content || [];
  const nextLines = foreground.nextSlideContent ?? foreground.slides?.[foreground.slideIndex + 1]?.content;
  const isLastSlide = foreground.totalSlides > 0 && foreground.slideIndex >= foreground.totalSlides - 1;
  const transformCase = (line: string) => (uppercaseMode ? line.toUpperCase() : line);

  return (
    <main className="grid flex-1 min-h-0 grid-cols-12 gap-6 overflow-hidden p-6">
      <Surface
        as="section"
        tone="base-subtle"
        border="subtle"
        radius="xl"
        padding="lg"
        shadow="lg"
        overflow="hidden"
        className="col-span-7 flex flex-col justify-between"
      >
        <Surface border="bottom" padding="b-md" className="flex items-center justify-between">
          <span className="font-mono text-xs font-bold tracking-widest uppercase text-accent">SLIDE ATUAL</span>
          {foreground.totalSlides > 0 && (
            <span className="font-mono text-sm font-semibold text-muted-foreground">
              Slide {foreground.slideIndex + 1} de {foreground.totalSlides}
            </span>
          )}
        </Surface>

        <PresencePanel
          contentKey={`${foreground.title ?? ''}-${foreground.slideIndex}-${currentLines.join('|')}`}
          speed="fast"
          className="my-auto"
        >
          <div className="flex flex-col gap-4 py-6">
            <StageCurrentSlideBody lines={currentLines} transformCase={transformCase} />
          </div>
        </PresencePanel>
      </Surface>

      <section className="col-span-5 flex flex-col gap-6 overflow-hidden">
        <Surface
          tone="base-subtle"
          border="subtle"
          radius="xl"
          padding="lg"
          overflow="y-auto"
          className="flex flex-1 flex-col"
        >
          <Surface border="bottom" padding="b-md" className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-warning-foreground">
              <ArrowRight className="h-4 w-4" />
              <span className="font-mono text-xs font-bold tracking-widest uppercase">PRÓXIMO SLIDE</span>
            </div>
            {isLastSlide && <Badge variant="default">FIM DO ITEM</Badge>}
          </Surface>

          <PresencePanel
            contentKey={`next-${foreground.slideIndex}-${(nextLines ?? []).join('|')}`}
            speed="fast"
            className="my-auto"
          >
            <div className="flex flex-col gap-2.5">
              <StageNextSlideBody nextLines={nextLines} isLastSlide={isLastSlide} transformCase={transformCase} />
            </div>
          </PresencePanel>
        </Surface>
      </section>
    </main>
  );
}

/** Renderiza o Monitor de Retorno (`/stage`) para púlpito, banda e ministros. */
export function StageView({ state, stageState }: StageViewProps) {
  const { clockText, elapsedSeconds } = useStageClock(state.projectedAt, state.mode);
  const { foreground, outputControl } = state;
  const isPresenting = state.mode !== 'EMPTY' && Boolean(state.projectedAt);

  return (
    <Surface tone="canvas" className="flex h-screen w-screen flex-col overflow-hidden select-none">
      <StageHeader
        title={foreground.title}
        reference={foreground.reference}
        blackout={outputControl.blackout}
        clearText={outputControl.clearText}
        freeze={outputControl.freeze}
        isPresenting={isPresenting}
        elapsedSeconds={elapsedSeconds}
        clockText={clockText}
      />

      <StagePastorBanner message={stageState.pastorMessage} />
      <StageSlidePanels foreground={foreground} uppercaseMode={stageState.uppercaseMode} />
    </Surface>
  );
}
