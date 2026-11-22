/**
 * @module @slices/navigation/ui/components/MonitorConfigModal
 * @description Modal de configuração de monitores de saída, resolução, tipografia e calibração física do projetor (FEAT-010).
 */

import { useState, useEffect } from 'react'
import {
  X,
  Monitor,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  ExternalLink,
  Check,
} from 'lucide-react'
import {
  DEFAULT_PROJECTOR_CONFIG,
  type ProjectorDisplayConfig,
  type AspectRatio,
} from '../../contracts/projector-contracts'
import { displayService } from '../services/display-service'
import type { MonitorDeviceInfo } from '../hooks/useMultiMonitor'

export interface MonitorConfigModalProps {
  isOpen: boolean
  onClose: () => void
  config: ProjectorDisplayConfig
  monitors: MonitorDeviceInfo[]
  onOpenProjectorWindow: (targetMonitorId?: string) => void
}

const FONT_FAMILIES = [
  {
    label: 'Inter (Padrão)',
    value: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  {
    label: 'Montserrat (Impacto)',
    value: '"Montserrat", Inter, sans-serif',
  },
  {
    label: 'Roboto (Legibilidade)',
    value: '"Roboto", "Segoe UI", sans-serif',
  },
  {
    label: 'Georgia (Clássica / Serifa)',
    value: 'Georgia, "Times New Roman", serif',
  },
  {
    label: 'Sistema Nativo',
    value: 'system-ui, -apple-system, sans-serif',
  },
]

const RESOLUTION_PRESETS: Array<{
  label: string
  width: number
  height: number
  aspectRatio: AspectRatio
}> = [
  { label: 'Full HD 1080p (1920×1080 • 16:9)', width: 1920, height: 1080, aspectRatio: '16:9' },
  { label: 'HD 720p (1280×720 • 16:9)', width: 1280, height: 720, aspectRatio: '16:9' },
  { label: 'WUXGA (1920×1200 • 16:10)', width: 1920, height: 1200, aspectRatio: '16:10' },
  { label: 'XGA Projetor Clássico (1024×768 • 4:3)', width: 1024, height: 768, aspectRatio: '4:3' },
]

/**
 * Tela/modal para selecionar saída de vídeo, ajustar tipografia e calibrar deslocamento físico do projetor.
 *
 * @param props - Propriedades do modal de monitores e calibração.
 * @returns Elemento JSX do modal ou null quando fechado.
 */
export function MonitorConfigModal({
  isOpen,
  onClose,
  config,
  monitors,
  onOpenProjectorWindow,
}: MonitorConfigModalProps) {
  const [draft, setDraft] = useState<ProjectorDisplayConfig>(config)
  const [isSaving, setIsSaving] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setDraft(config)
      setSavedNotice(false)
    }
  }, [isOpen, config])

  if (!isOpen) return null

  const persistDraft = async (nextDraft: ProjectorDisplayConfig) => {
    setDraft(nextDraft)
    setIsSaving(true)
    setSavedNotice(false)
    try {
      await displayService.saveProjectorConfig(nextDraft)
      setSavedNotice(true)
    } finally {
      setIsSaving(false)
    }
  }

  const updateCalibration = (
    patch: Partial<ProjectorDisplayConfig['calibration']>,
  ) => {
    const nextCalibration = {
      offsetX: Math.max(-400, Math.min(400, patch.offsetX ?? draft.calibration.offsetX)),
      offsetY: Math.max(-400, Math.min(400, patch.offsetY ?? draft.calibration.offsetY)),
      scaleX: Math.max(0.5, Math.min(1.5, patch.scaleX ?? draft.calibration.scaleX)),
      scaleY: Math.max(0.5, Math.min(1.5, patch.scaleY ?? draft.calibration.scaleY)),
    }
    setDraft((prev) => ({ ...prev, calibration: nextCalibration }))
  }

  const nudgeCalibration = (deltaX: number, deltaY: number) => {
    const nextDraft: ProjectorDisplayConfig = {
      ...draft,
      calibration: {
        ...draft.calibration,
        offsetX: Math.max(-400, Math.min(400, draft.calibration.offsetX + deltaX)),
        offsetY: Math.max(-400, Math.min(400, draft.calibration.offsetY + deltaY)),
      },
    }
    void persistDraft(nextDraft)
  }

  const selectedResolutionKey = `${draft.resolution.width}x${draft.resolution.height}`

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
    >
      <div
        data-testid="monitor-config-modal"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-100 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/90 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Monitor className="h-4 w-4 text-zinc-400" strokeWidth={1.75} />
            <div>
              <h2 className="text-sm font-semibold text-white">
                Configuração de Monitores & Projetor
              </h2>
              <p className="text-[11px] text-zinc-400">
                Saída HDMI, resolução, escala tipográfica e deslocamento físico do projetor
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5 text-xs">
          {/* 1. Seleção de Monitor / Saída */}
          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Monitores Detectados ({monitors.length})
              </span>
              <button
                type="button"
                onClick={() => onOpenProjectorWindow(draft.targetMonitorId)}
                className="flex items-center gap-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 px-2.5 py-1 text-[11px] font-medium text-zinc-200 transition"
              >
                <ExternalLink className="h-3 w-3 text-zinc-400" />
                <span>Abrir Janela no Monitor</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {monitors.map((monitorItem) => {
                const isActive = draft.targetMonitorId === monitorItem.id
                return (
                  <button
                    key={monitorItem.id}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, targetMonitorId: monitorItem.id }))}
                    className={`flex items-center justify-between rounded-lg border p-2.5 text-left transition ${
                      isActive
                        ? 'border-sky-400/70 bg-sky-950/25 ring-1 ring-sky-400/40'
                        : 'border-zinc-800 bg-zinc-900/50 hover:bg-zinc-900'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <p className="font-medium text-zinc-100 truncate">{monitorItem.label}</p>
                      <p className="text-[10px] font-mono text-zinc-400 tabular-nums">
                        {monitorItem.width}×{monitorItem.height}
                        {monitorItem.isPrimary ? ' • Principal' : ' • Secundário'}
                      </p>
                    </div>
                    {isActive && <Check className="h-4 w-4 text-sky-400 shrink-0" />}
                  </button>
                )
              })}
            </div>
          </section>

          {/* 2. Resolução, Fonte e Tamanho Base */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg border border-zinc-800/80 bg-zinc-900/35 p-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium text-zinc-400">Resolução e Proporção</span>
              <select
                value={selectedResolutionKey}
                onChange={(event) => {
                  const found = RESOLUTION_PRESETS.find(
                    (preset) => `${preset.width}x${preset.height}` === event.target.value,
                  )
                  if (found) {
                    setDraft((prev) => ({
                      ...prev,
                      aspectRatio: found.aspectRatio,
                      resolution: { width: found.width, height: found.height },
                    }))
                  }
                }}
                className="rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-zinc-600"
              >
                {RESOLUTION_PRESETS.map((preset) => (
                  <option key={preset.label} value={`${preset.width}x${preset.height}`}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium text-zinc-400">Fonte de Saída</span>
              <select
                value={draft.fontFamily}
                onChange={(event) => setDraft((prev) => ({ ...prev, fontFamily: event.target.value }))}
                className="rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-zinc-600"
              >
                {FONT_FAMILIES.map((font) => (
                  <option key={font.label} value={font.value}>
                    {font.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Escala de Texto</span>
                <span className="font-mono tabular-nums text-zinc-200">
                  {Math.round(draft.fontSizeScale * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.7}
                max={1.6}
                step={0.05}
                value={draft.fontSizeScale}
                onChange={(event) =>
                  setDraft((prev) => ({
                    ...prev,
                    fontSizeScale: Number(event.target.value),
                  }))
                }
                className="accent-zinc-200"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[11px] text-zinc-400">
                <span>Margem Segura (Safe Area)</span>
                <span className="font-mono tabular-nums text-zinc-200">
                  {draft.safeAreaMarginPercent}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={20}
                step={1}
                value={draft.safeAreaMarginPercent}
                onChange={(event) =>
                  setDraft((prev) => ({
                    ...prev,
                    safeAreaMarginPercent: Number(event.target.value),
                  }))
                }
                className="accent-zinc-200"
              />
            </label>
          </section>

          {/* 3. Calibração Física para Projetor (Posição e Enquadramento) */}
          <section className="flex flex-col gap-3 rounded-lg border border-zinc-800/80 bg-zinc-900/35 p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-semibold text-zinc-100">
                  Calibração Física do Projetor
                </h3>
                <p className="text-[11px] text-zinc-400">
                  Suba, desça ou centralize a imagem projetada diretamente na tela do telão
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const resetConfig: ProjectorDisplayConfig = {
                    ...draft,
                    calibration: { ...DEFAULT_PROJECTOR_CONFIG.calibration },
                  }
                  void persistDraft(resetConfig)
                }}
                className="flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800 transition"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Zerar Posição</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              {/* Pad direcional rápido */}
              <div className="sm:col-span-4 flex flex-col items-center gap-1.5 rounded-lg border border-zinc-800/80 bg-zinc-950/60 p-3">
                <button
                  type="button"
                  title="Subir imagem (5px)"
                  onClick={() => nudgeCalibration(0, -5)}
                  className="rounded border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-200 hover:bg-zinc-800 transition"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    title="Mover à esquerda (5px)"
                    onClick={() => nudgeCalibration(-5, 0)}
                    className="rounded border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-200 hover:bg-zinc-800 transition"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Centralizar (0, 0)"
                    onClick={() =>
                      void persistDraft({
                        ...draft,
                        calibration: { ...draft.calibration, offsetX: 0, offsetY: 0 },
                      })
                    }
                    className="rounded border border-zinc-700 bg-zinc-800 px-2 py-1 text-[10px] font-mono text-zinc-200 hover:bg-zinc-700 transition"
                  >
                    0,0
                  </button>
                  <button
                    type="button"
                    title="Mover à direita (5px)"
                    onClick={() => nudgeCalibration(5, 0)}
                    className="rounded border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-200 hover:bg-zinc-800 transition"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  title="Descer imagem (5px)"
                  onClick={() => nudgeCalibration(0, 5)}
                  className="rounded border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-200 hover:bg-zinc-800 transition"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Sliders finos X/Y e Escala */}
              <div className="sm:col-span-8 flex flex-col gap-2.5">
                <label className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] text-zinc-400">
                    <span>Deslocamento Horizontal (X)</span>
                    <span className="font-mono tabular-nums text-zinc-200">
                      {draft.calibration.offsetX} px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-400}
                    max={400}
                    step={1}
                    value={draft.calibration.offsetX}
                    onChange={(event) =>
                      updateCalibration({ offsetX: Number(event.target.value) })
                    }
                    className="accent-zinc-200"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] text-zinc-400">
                    <span>Deslocamento Vertical (Y)</span>
                    <span className="font-mono tabular-nums text-zinc-200">
                      {draft.calibration.offsetY} px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-400}
                    max={400}
                    step={1}
                    value={draft.calibration.offsetY}
                    onChange={(event) =>
                      updateCalibration({ offsetY: Number(event.target.value) })
                    }
                    className="accent-zinc-200"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    <div className="flex justify-between text-[11px] text-zinc-400">
                      <span>Zoom Horizontal</span>
                      <span className="font-mono tabular-nums text-zinc-200">
                        {Math.round(draft.calibration.scaleX * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={1.5}
                      step={0.01}
                      value={draft.calibration.scaleX}
                      onChange={(event) =>
                        updateCalibration({ scaleX: Number(event.target.value) })
                      }
                      className="accent-zinc-200"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <div className="flex justify-between text-[11px] text-zinc-400">
                      <span>Zoom Vertical</span>
                      <span className="font-mono tabular-nums text-zinc-200">
                        {Math.round(draft.calibration.scaleY * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={1.5}
                      step={0.01}
                      value={draft.calibration.scaleY}
                      onChange={(event) =>
                        updateCalibration({ scaleY: Number(event.target.value) })
                      }
                      className="accent-zinc-200"
                    />
                  </label>
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className="flex items-center justify-between border-t border-zinc-800 bg-zinc-950 px-5 py-3">
          <span className="text-[11px] text-emerald-400">
            {savedNotice ? 'Calibração aplicada e sincronizada com o telão.' : ''}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800 transition"
            >
              Fechar
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void persistDraft(draft)}
              className="rounded-md bg-zinc-100 hover:bg-white px-4 py-1.5 text-xs font-semibold text-zinc-950 transition disabled:opacity-50"
            >
              {isSaving ? 'Aplicando...' : 'Aplicar Configurações'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
