/**
 * @module slices/stage/ui/components/StageView
 * @description Monitor de Retorno de Palco (`/stage` - RF-02, RF-25).
 * Tela dedicada de alto contraste para púlpito e músicos: exibe slide atual, próximo slide em destaque,
 * relógio de cabeçalho tabular e cronômetro de pregação sincronizado.
 */

import { Clock, Timer, ArrowRight, AlertCircle } from 'lucide-react';
import type { ScreenState } from '@lumen/core';
import { formatCountdownTime, type LiveStageState, type PastorMessage } from '../../contracts/stage-contracts';
import { Badge } from '@ui/components/ui/badge';
import { useStageClock } from '../hooks/useStageClock';

/**
 * Propriedades do Monitor de Retorno de Palco (`/stage`).
 */
interface StageViewProps {
  state: ScreenState;
  stageState: LiveStageState;
}

const PASTOR_BANNER_CLASSES: Record<PastorMessage['level'], string> = {
  urgent: 'border-red-500/40 bg-red-500/20 text-red-200',
  warning: 'border-amber-500/40 bg-amber-500/20 text-amber-200',
  info: 'border-sky-500/40 bg-sky-500/20 text-sky-200',
};

function resolveTimerBoxClasses(isRunning: boolean, isOvertime: boolean): string {
  if (isOvertime) return 'border-red-500/50 bg-red-500/15 text-red-300 animate-pulse';
  if (isRunning) return 'border-sky-500/40 bg-sky-500/10 text-sky-300';
  return 'border-white/10 bg-slate-800/70 text-slate-300';
}

interface StageNextSlideBodyProps {
  nextLines?: string[];
  isLastSlide: boolean;
  transformCase: (line: string) => string;
}

function StageNextSlideBody({ nextLines, isLastSlide, transformCase }: StageNextSlideBodyProps) {
  if (nextLines && nextLines.length > 0) {
    return (
      <>
        {nextLines.map((line, index) => (
          <p key={`next-${index}`} className="text-2xl font-semibold leading-relaxed text-slate-300">
            {transformCase(line)}
          </p>
        ))}
      </>
    );
  }
  if (isLastSlide) {
    return <p className="text-xl font-mono font-semibold text-amber-400/80">— FIM DA MÚSICA / APRESENTAÇÃO —</p>;
  }
  return <p className="text-base text-slate-500 italic">Aguardando próximo slide...</p>;
}

interface StageHeaderProps {
  title?: string;
  reference?: string;
  blackout: boolean;
  clearText: boolean;
  timerLabel: string;
  timerBoxClasses: string;
  remainingSeconds: number;
  clockText: string;
}

function StageHeader({
  title,
  reference,
  blackout,
  clearText,
  timerLabel,
  timerBoxClasses,
  remainingSeconds,
  clockText,
}: StageHeaderProps) {
  return (
    <header className="flex h-20 items-center justify-between border-b border-white/10 bg-slate-900 px-8">
      <div className="flex items-center gap-4">
        <Badge variant="live">PALCO / RETORNO</Badge>
        {title && <span className="text-lg font-semibold text-slate-200 truncate max-w-md">{title}</span>}
        {reference && <span className="text-base font-medium text-sky-400">{reference}</span>}
        {blackout && <Badge variant="danger">TELÃO EM BLACKOUT</Badge>}
        {clearText && <Badge variant="danger">TEXTO OCULTO NO TELÃO</Badge>}
      </div>

      <div className="flex items-center gap-8">
        <div className={`flex items-center gap-3 rounded-xl border px-5 py-2 font-mono ${timerBoxClasses}`}>
          <Timer className="h-5 w-5" />
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-wider text-slate-400">{timerLabel}</span>
            <span className="text-3xl font-bold tracking-tight tabular-nums">
              {formatCountdownTime(remainingSeconds, true)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-slate-800/50 px-5 py-2 font-mono">
          <Clock className="h-5 w-5 text-slate-400" />
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-wider text-slate-400">HORA LOCAL</span>
            <span className="text-3xl font-bold tracking-tight text-white tabular-nums">{clockText}</span>
          </div>
        </div>
      </div>
    </header>
  );
}

function StageCurrentSlideBody({ lines, transformCase }: { lines: string[]; transformCase: (line: string) => string }) {
  if (lines.length === 0) {
    return <p className="text-2xl font-medium text-slate-500 italic">Nenhum texto em exibição no momento</p>;
  }
  return (
    <>
      {lines.map((line, index) => (
        <p key={`${line}-${index}`} className="text-4xl font-bold leading-snug tracking-tight text-white">
          {transformCase(line)}
        </p>
      ))}
    </>
  );
}

/**
 * Renderiza o Monitor de Retorno (`/stage`) para púlpito, banda e ministros.
 */
export function StageView({ state, stageState }: StageViewProps) {
  const { clockText, remainingSeconds } = useStageClock(stageState.timer);

  const { foreground, outputControl, mode } = state;
  const isOvertime = stageState.timer.isRunning && remainingSeconds < 0;
  const currentLines = foreground.content || [];
  const nextLines = foreground.nextSlideContent ?? foreground.slides?.[foreground.slideIndex + 1]?.content;
  const isLastSlide = foreground.totalSlides > 0 && foreground.slideIndex >= foreground.totalSlides - 1;
  const timerBoxClasses = resolveTimerBoxClasses(stageState.timer.isRunning, isOvertime);
  const transformCase = (line: string) => (stageState.uppercaseMode ? line.toUpperCase() : line);

  return (
    <div className="flex h-screen w-screen flex-col bg-slate-950 text-slate-50 select-none overflow-hidden">
      <StageHeader
        title={foreground.title}
        reference={foreground.reference}
        blackout={outputControl.blackout}
        clearText={outputControl.clearText}
        timerLabel={stageState.timer.label}
        timerBoxClasses={timerBoxClasses}
        remainingSeconds={remainingSeconds}
        clockText={clockText}
      />

      {stageState.pastorMessage && (
        <div
          className={`flex items-center justify-center gap-3 border-b px-8 py-3 text-xl font-bold ${PASTOR_BANNER_CLASSES[stageState.pastorMessage.level]}`}
        >
          <AlertCircle className="h-6 w-6 shrink-0" />
          <span>RECADO DA CABINE: {stageState.pastorMessage.message}</span>
        </div>
      )}

      <main className="grid flex-1 grid-cols-12 gap-6 p-6 overflow-hidden">
        <section className="col-span-7 flex flex-col justify-between rounded-2xl border border-white/10 bg-slate-900/90 p-8 shadow-xl overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <span className="font-mono text-xs font-bold tracking-widest text-sky-400 uppercase">
              SLIDE ATUAL ({mode})
            </span>
            {foreground.totalSlides > 0 && (
              <span className="font-mono text-sm font-semibold text-slate-400">
                Slide {foreground.slideIndex + 1} de {foreground.totalSlides}
              </span>
            )}
          </div>

          <div className="my-auto flex flex-col gap-4 py-6">
            <StageCurrentSlideBody lines={currentLines} transformCase={transformCase} />
          </div>

          <div className="flex items-center justify-between border-t border-white/5 pt-3 text-xs text-slate-500">
            <span>LumenLite Stage Monitor</span>
            <span>Sincronizado em Tempo Real (Sub-ms)</span>
          </div>
        </section>

        <section className="col-span-5 flex flex-col gap-6 overflow-hidden">
          <div className="flex flex-1 flex-col rounded-2xl border border-white/10 bg-slate-900/60 p-6 overflow-y-auto">
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 text-amber-400">
                <ArrowRight className="h-4 w-4" />
                <span className="font-mono text-xs font-bold tracking-widest uppercase">PRÓXIMO SLIDE</span>
              </div>
              {isLastSlide && <Badge variant="default">FIM DO ITEM</Badge>}
            </div>

            <div className="flex flex-col gap-2.5 my-auto">
              <StageNextSlideBody nextLines={nextLines} isLastSlide={isLastSlide} transformCase={transformCase} />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
