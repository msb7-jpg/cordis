/**
 * @module @slices/navigation/ui/components/OutputMonitorPanel
 * @description Coluna 4 do console com preview 16:9 fiel, seletor unificado de saída, player de áudio ambiente e galeria de fundos.
 */

import { useState, useEffect } from 'react'
import { ExternalLink, Monitor, Clock } from 'lucide-react'
import type { ScreenState } from '@lumen/core'
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts'
import { ProjectorScreen } from './ProjectorScreen'
import { OutputControlsToolbar } from './OutputControlsToolbar'
import { UnifiedMediaPlayerPanel } from '@slices/media/ui/components/UnifiedMediaPlayerPanel'
import { ResizableSplitPane } from '@ui/components/ui/ResizableSplitPane'

export interface OutputMonitorPanelProps {
  state: ScreenState
  stageState?: LiveStageState
  onToggleOutputControl: (target: 'blackout' | 'clearText' | 'freeze') => void
}

/**
 * Painel da Coluna 4 do operador contendo preview de saída 16:9, áudio ambiente e mídias.
 *
 * @param props - Propriedades do painel.
 * @param props.state - Estado reativo da projeção FSM.
 * @param props.onSelectBackground - Callback para despacho de novo fundo de projeção.
 * @param props.onProjectMedia - Callback para projetar mídia em tela cheia.
 * @returns Elemento JSX com preview 16:9 e abas de áudio/mídia.
 */
function formatElapsedProjection(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds))
  const hours = Math.floor(safe / 3600)
  const mins = Math.floor((safe % 3600) / 60)
  const secs = safe % 60
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function OutputMonitorPanel({
  state,
  stageState,
  onToggleOutputControl,
}: OutputMonitorPanelProps) {
  const [nowMs, setNowMs] = useState(() => Date.now())
  const isOutputLive = state.mode !== 'EMPTY' && !state.outputControl.blackout

  useEffect(() => {
    if (!state.projectedAt || state.mode === 'EMPTY') return
    setNowMs(Date.now())
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [state.projectedAt, state.mode])

  const elapsedSeconds =
    state.projectedAt && state.mode !== 'EMPTY' ? Math.max(0, Math.floor((nowMs - state.projectedAt) / 1000)) : 0

  const handleOpenProjectorWindow = () => {
    window.open('/projector', 'LumenLiteProjector', 'width=1280,height=720,menubar=no,toolbar=no')
  }

  return (
    <section className="flex h-full flex-col bg-zinc-950 p-3 border-l border-zinc-800/80 overflow-hidden">
      <ResizableSplitPane
        direction="vertical"
        initialSizes={[42, 58]}
        minSizes={[25, 25]}
        storageKey="lumen-split-output-vertical"
        className="flex-1 gap-2"
      >
        <div className="flex flex-col gap-2 overflow-y-auto pb-1">
          {/* Header Unificado do Monitor de Saída */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                  state.outputControl.blackout
                    ? 'bg-red-500'
                    : isOutputLive
                      ? 'bg-emerald-500 animate-pulse'
                      : 'bg-zinc-600'
                }`}
              />
              <Monitor className="h-3.5 w-3.5 text-zinc-400 shrink-0" strokeWidth={1.75} />
              <span className="truncate text-[11px] font-semibold text-zinc-200">
                Saída: Telão Principal (1080p)
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {state.mode !== 'EMPTY' && state.projectedAt && (
                <span
                  title="Tempo decorrido de projeção do item atual"
                  className="flex items-center gap-1 rounded-md bg-zinc-900 px-1.5 py-0.5 tabular-nums font-mono text-[10px] font-medium text-zinc-300 border border-zinc-800"
                >
                  <Clock className="h-2.5 w-2.5 text-zinc-400" />
                  <span>{formatElapsedProjection(elapsedSeconds)}</span>
                </span>
              )}
              <button
                type="button"
                onClick={handleOpenProjectorWindow}
                title="Abrir janela externa de projeção para o segundo monitor ou telão"
                className="flex items-center gap-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-200 border border-zinc-800 transition shrink-0"
              >
                <ExternalLink className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
                <span>Abrir Telão</span>
              </button>
            </div>
          </div>

          {/* Canvas do Monitor de Saída (16:9 Real com Escalonamento Proporcional) */}
          <div
            data-testid="output-monitor-canvas"
            className="relative aspect-video w-full rounded-lg bg-black overflow-hidden border border-zinc-800/80 transition"
          >
            <ProjectorScreen state={state} stageState={stageState} isPreview={true} />
          </div>

          {/* Controles de Saída (Blackout, Ocultar Letra, Congelar) alinhados à esquerda abaixo do preview */}
          <div className="flex items-center justify-start pt-0.5">
            <OutputControlsToolbar
              outputControl={state.outputControl}
              onToggleOutputControl={onToggleOutputControl}
            />
          </div>
        </div>

        <div className="flex h-full flex-col gap-2 overflow-hidden pt-1">
          {/* Player Unificado de Áudio & Vídeo */}
          <div className="flex-1 min-h-0 overflow-y-auto">
            <UnifiedMediaPlayerPanel state={state} />
          </div>
        </div>
      </ResizableSplitPane>
    </section>
  )
}
