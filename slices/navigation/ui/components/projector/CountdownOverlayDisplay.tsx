/**
 * @module slices/navigation/ui/components/CountdownOverlayDisplay
 * @description Renderizador de contagem regressiva ao vivo em tempo real sobre o telão de projeção.
 */

import type { ForegroundLayer } from '@cordis/core';
import { formatCountdownTime, type StageTimerState } from '@slices/stage/contracts/stage-contracts';
import type { ProjectorDisplayConfig } from '../../../contracts/projector-contracts';
import { DEFAULT_PROJECTOR_CONFIG } from '../../../contracts/projector-contracts';
import { useCountdownClock } from '../../hooks/useCountdownClock';

/**
 * Propriedades do renderizador de contagem regressiva sobre o telão.
 */
interface CountdownOverlayDisplayProps {
  timer?: StageTimerState | null;
  foreground: ForegroundLayer;
  config?: ProjectorDisplayConfig;
}

function resolveCountdownView(
  timer: StageTimerState | null | undefined,
  foreground: ForegroundLayer,
  remainingSeconds: number,
  fontSizeScale: number,
) {
  const displaySeconds = Math.max(0, remainingSeconds);
  const isFinished = remainingSeconds <= 0 && Boolean(timer);
  const formattedTime = formatCountdownTime(displaySeconds, timer?.zeroFill ?? true);
  const textBefore = timer?.textBefore || foreground.title || '';
  const textAfter = timer?.textAfter || '';
  const clockFontSize = Math.round(180 * fontSizeScale);
  return { isFinished, formattedTime, textBefore, textAfter, clockFontSize };
}

/**
 * Renderiza o relógio regressivo em tempo real sobre o fundo de projeção.
 */
export function CountdownOverlayDisplay({
  timer,
  foreground,
  config = DEFAULT_PROJECTOR_CONFIG,
}: CountdownOverlayDisplayProps) {
  const remainingSeconds = useCountdownClock(timer);
  const { isFinished, formattedTime, textBefore, textAfter, clockFontSize } = resolveCountdownView(
    timer,
    foreground,
    remainingSeconds,
    config.fontSizeScale ?? 1,
  );

  return (
    <div
      className="relative z-30 flex h-full w-full flex-col items-center justify-center text-center select-none"
      style={{
        padding: `${config.safeAreaMarginPercent}%`,
        fontFamily: config.fontFamily,
      }}
    >
      {!isFinished && textBefore && (
        <p
          className="mb-6 text-4xl font-semibold tracking-wider uppercase text-foreground-secondary"
          style={{ textShadow: config.textShadow }}
        >
          {textBefore}
        </p>
      )}

      {isFinished && textAfter ? (
        <p
          className="text-7xl font-extrabold tracking-tight"
          style={{ textShadow: config.textShadow, color: config.textColor }}
        >
          {textAfter}
        </p>
      ) : (
        <div
          data-testid="projector-countdown-value"
          className="font-mono font-bold leading-none tracking-tight tabular-nums"
          style={{
            textShadow: config.textShadow,
            color: config.textColor,
            fontSize: `${clockFontSize}px`,
          }}
        >
          {formattedTime}
        </div>
      )}

      {!isFinished && textAfter && (
        <p
          className="mt-8 text-3xl font-medium tracking-wide text-accent-soft"
          style={{ textShadow: config.textShadow }}
        >
          {textAfter}
        </p>
      )}
    </div>
  );
}
