/**
 * @module @slices/navigation/ui/components/CountdownOverlayDisplay
 * @description Renderizador de contagem regressiva ao vivo em tempo real sobre o telão de projeção.
 */

import { useEffect, useState } from 'react'
import type { ForegroundLayer } from '@lumen/core'
import {
  computeRemainingSeconds,
  type StageTimerState,
} from '@slices/stage/contracts/stage-contracts'
import { formatCountdownTime } from '@slices/stage/daemon/stage-engine'
import type { ProjectorDisplayConfig } from '../../contracts/projector-contracts'
import { DEFAULT_PROJECTOR_CONFIG } from '../../contracts/projector-contracts'

export interface CountdownOverlayDisplayProps {
  timer?: StageTimerState | null
  foreground: ForegroundLayer
  config?: ProjectorDisplayConfig
}

/**
 * Renderiza o relógio regressivo em tempo real sobre o fundo de projeção.
 *
 * @param props - Propriedades do componente.
 * @param props.timer - Estado reativo do cronômetro vindo do StageEngine.
 * @param props.foreground - Camada foreground com textos auxiliares de fallback.
 * @param props.config - Configurações visuais do projetor.
 * @returns Elemento JSX da contagem regressiva animada segundo a segundo.
 */
export function CountdownOverlayDisplay({
  timer,
  foreground,
  config = DEFAULT_PROJECTOR_CONFIG,
}: CountdownOverlayDisplayProps) {
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    timer ? computeRemainingSeconds(timer) : 0,
  )

  useEffect(() => {
    if (!timer) {
      setRemainingSeconds(0)
      return
    }

    const syncClock = () => {
      setRemainingSeconds(computeRemainingSeconds(timer))
    }

    syncClock()
    if (!timer.isRunning) return

    const interval = window.setInterval(syncClock, 250)
    return () => window.clearInterval(interval)
  }, [timer])

  const displaySeconds = Math.max(0, remainingSeconds)
  const isFinished = remainingSeconds <= 0 && Boolean(timer)
  const formattedTime = formatCountdownTime(displaySeconds, timer?.zeroFill ?? true)
  const textBefore = timer?.textBefore || foreground.title || ''
  const textAfter = timer?.textAfter || ''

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
          className="mb-6 text-4xl font-semibold tracking-wider uppercase text-zinc-200"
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
          className="font-mono text-[180px] font-bold leading-none tracking-tight tabular-nums"
          style={{
            textShadow: config.textShadow,
            color: config.textColor,
            fontSize: `${Math.round(180 * (config.fontSizeScale ?? 1))}px`,
          }}
        >
          {formattedTime}
        </div>
      )}

      {!isFinished && textAfter && (
        <p
          className="mt-8 text-3xl font-medium tracking-wide text-sky-300"
          style={{ textShadow: config.textShadow }}
        >
          {textAfter}
        </p>
      )}
    </div>
  )
}
