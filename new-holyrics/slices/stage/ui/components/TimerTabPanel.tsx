/**
 * @module @slices/stage/ui/components/TimerTabPanel
 * @description Aba de Cronômetro Regressivo de Palco e Contagem Regressiva até Horário Alvo.
 */

import { useState, useEffect, useMemo } from 'react'
import { Timer, Play, Pause, RotateCcw, Monitor } from 'lucide-react'
import { Button } from '@ui/components/ui/button'
import { Input } from '@ui/components/ui/input'
import { Badge } from '@ui/components/ui/badge'
import {
  computeRemainingSeconds,
  normalizeTargetTime,
  type LiveStageState,
} from '../../contracts/stage-contracts'
import {
  calculateSecondsUntilTargetTime,
  formatCountdownTime,
} from '../../daemon/stage-engine'
import { stageService } from '../services/stage-service'

export interface TimerTabPanelProps {
  stageState: LiveStageState
}

/**
 * Painel de cronômetros regressivos por duração ou horário alvo (`HH:mm` / `H:mm`).
 *
 * @param props - Propriedades da aba de cronômetro.
 * @param props.stageState - Estado reativo do palco e cronômetro.
 * @returns Elemento JSX com leitura decrescente em tempo real e controles.
 */
export function TimerTabPanel({ stageState }: TimerTabPanelProps) {
  const [timerLabel, setTimerLabel] = useState(stageState.timer.label || 'Cronômetro')
  const [timerMinutes, setTimerMinutes] = useState('30')
  const [targetTime, setTargetTime] = useState(stageState.timer.targetTime || '19:30')
  const [timerMode, setTimerMode] = useState<'DURATION' | 'TARGET_TIME'>(
    stageState.timer.mode || 'DURATION',
  )
  const [textBefore, setTextBefore] = useState(stageState.timer.textBefore || 'Início em')
  const [textAfter, setTextAfter] = useState(stageState.timer.textAfter || 'Bem-vindos ao Culto')
  const [timerError, setTimerError] = useState<string | null>(null)

  const [liveRemainingSeconds, setLiveRemainingSeconds] = useState<number>(() =>
    computeRemainingSeconds(stageState.timer),
  )

  useEffect(() => {
    const syncCountdown = () => {
      setLiveRemainingSeconds(computeRemainingSeconds(stageState.timer))
    }

    syncCountdown()
    const interval = window.setInterval(syncCountdown, 250)
    return () => window.clearInterval(interval)
  }, [stageState.timer])

  const targetPreviewSeconds = useMemo(() => {
    if (timerMode !== 'TARGET_TIME') return null
    const normalized = normalizeTargetTime(targetTime)
    if (!normalized) return null
    return calculateSecondsUntilTargetTime(normalized)
  }, [timerMode, targetTime, liveRemainingSeconds])

  const isOvertime = stageState.timer.isRunning && liveRemainingSeconds < 0

  const handleStartTimer = async (projectOnScreen = false) => {
    if (timerMode === 'TARGET_TIME') {
      const normalized = normalizeTargetTime(targetTime)
      if (!normalized) {
        setTimerError('Informe um horário válido no formato H:mm ou HH:mm (ex: 7:30 ou 19:30).')
        return
      }
      setTimerError(null)
      setTargetTime(normalized)
      await stageService.controlTimer({
        action: 'start',
        mode: 'TARGET_TIME',
        label: timerLabel.trim() || 'Contagem Regressiva',
        targetTime: normalized,
        textBefore,
        textAfter,
        projectOnScreen,
      })
      return
    }

    const mins = Number(timerMinutes)
    if (!Number.isFinite(mins) || mins < 1 || mins > 600) {
      setTimerError('Informe uma duração entre 1 e 600 minutos.')
      return
    }

    setTimerError(null)
    await stageService.controlTimer({
      action: 'start',
      mode: 'DURATION',
      label: timerLabel.trim() || 'Cronômetro',
      durationSeconds: Math.round(mins * 60),
      textBefore,
      textAfter,
      projectOnScreen,
    })
  }

  const handleResetTimer = async () => {
    if (timerMode === 'TARGET_TIME') {
      const normalized = normalizeTargetTime(targetTime)
      if (!normalized) {
        setTimerError('Informe um horário válido no formato H:mm ou HH:mm (ex: 7:30 ou 19:30).')
        return
      }
      setTimerError(null)
      await stageService.controlTimer({
        action: 'reset',
        mode: 'TARGET_TIME',
        label: timerLabel.trim() || 'Contagem Regressiva',
        targetTime: normalized,
        textBefore,
        textAfter,
      })
      return
    }

    const mins = Math.max(1, Number(timerMinutes) || 30)
    setTimerError(null)
    await stageService.controlTimer({
      action: 'reset',
      mode: 'DURATION',
      label: timerLabel.trim() || 'Cronômetro',
      durationSeconds: Math.round(mins * 60),
      textBefore,
      textAfter,
    })
  }

  return (
    <div className="flex flex-col gap-4 text-xs">
      {/* Visor Ao Vivo em Tempo Real (Decrescente) */}
      <div
        className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
          isOvertime
            ? 'border-red-500/40 bg-red-500/10'
            : stageState.timer.isRunning
              ? 'border-emerald-500/30 bg-emerald-500/10'
              : 'border-zinc-800 bg-zinc-900'
        }`}
      >
        <div className="flex items-center gap-3">
          <Timer
            className={`h-5 w-5 ${
              isOvertime
                ? 'text-red-400'
                : stageState.timer.isRunning
                  ? 'text-emerald-400'
                  : 'text-zinc-400'
            }`}
          />
          <div className="flex flex-col">
            <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
              {stageState.timer.label}
              {stageState.timer.mode === 'TARGET_TIME' && stageState.timer.targetTime
                ? ` · Alvo ${stageState.timer.targetTime}`
                : ''}
            </span>
            <span
              data-testid="stage-modal-countdown-readout"
              className={`font-mono text-3xl font-bold tracking-tight tabular-nums ${
                isOvertime ? 'text-red-300' : 'text-zinc-50'
              }`}
            >
              {formatCountdownTime(liveRemainingSeconds, stageState.timer.zeroFill)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {stageState.timer.isRunning ? (
            <Badge variant={isOvertime ? 'danger' : 'success'}>
              {isOvertime ? 'TEMPO ESGOTADO' : 'RODANDO'}
            </Badge>
          ) : (
            <Badge variant="default">PAUSADO</Badge>
          )}
        </div>
      </div>

      {/* Configuração de Modo e Parâmetros */}
      <div className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-4">
        <div className="inline-flex w-fit items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 p-1">
          <Button
            size="sm"
            variant={timerMode === 'DURATION' ? 'activeInfo' : 'ghost'}
            onClick={() => {
              setTimerMode('DURATION')
              setTimerError(null)
            }}
          >
            Contagem (Minutos)
          </Button>
          <Button
            size="sm"
            variant={timerMode === 'TARGET_TIME' ? 'activeInfo' : 'ghost'}
            onClick={() => {
              setTimerMode('TARGET_TIME')
              setTimerError(null)
            }}
          >
            Até Horário (HH:mm)
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-zinc-400">Rótulo do Cronômetro</label>
            <Input
              value={timerLabel}
              onChange={(event) => setTimerLabel(event.target.value)}
              placeholder="Ex: Pregação, Início do Culto"
            />
          </div>

          {timerMode === 'DURATION' ? (
            <div>
              <label className="mb-1 block text-zinc-400">Minutos (a partir de agora)</label>
              <Input
                type="number"
                min={1}
                max={600}
                value={timerMinutes}
                onChange={(event) => {
                  setTimerMinutes(event.target.value)
                  if (timerError) setTimerError(null)
                }}
              />
            </div>
          ) : (
            <div>
              <label className="mb-1 block text-zinc-400">
                Horário Alvo (ex: 7:30, 19:30)
              </label>
              <Input
                type="text"
                value={targetTime}
                onChange={(event) => {
                  setTargetTime(event.target.value)
                  if (timerError) setTimerError(null)
                }}
                placeholder="Ex: 7:30 ou 19:30"
                className={timerError ? 'border-rose-500/80' : undefined}
              />
              {targetPreviewSeconds !== null && (
                <p className="mt-1 text-[10px] font-mono text-zinc-400">
                  Duração calculada: {formatCountdownTime(targetPreviewSeconds)}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-zinc-400">Texto acima (quando projetado)</label>
            <Input
              value={textBefore}
              onChange={(event) => setTextBefore(event.target.value)}
              placeholder="Ex: Início em"
            />
          </div>
          <div>
            <label className="mb-1 block text-zinc-400">Texto final (ao zerar)</label>
            <Input
              value={textAfter}
              onChange={(event) => setTextAfter(event.target.value)}
              placeholder="Ex: Bem-vindos ao Culto"
            />
          </div>
        </div>

        {timerError && <p className="text-[11px] font-medium text-rose-400">{timerError}</p>}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button onClick={() => void handleStartTimer(false)}>
            <Play className="h-3.5 w-3.5" />
            <span>Iniciar no Palco</span>
          </Button>
          <Button variant="secondary" onClick={() => void handleStartTimer(true)}>
            <Monitor className="h-3.5 w-3.5 text-zinc-400" />
            <span>Projetar no Telão</span>
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => void stageService.controlTimer({ action: 'pause' })}
            title="Pausar"
          >
            <Pause className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => void handleResetTimer()}
            title="Reiniciar"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  )
}
