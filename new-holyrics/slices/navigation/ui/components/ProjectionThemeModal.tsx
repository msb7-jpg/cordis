/**
 * @module @slices/navigation/ui/components/ProjectionThemeModal
 * @description Modal de configuração do Tema Global da projeção (fundo padrão, fundo bíblico e tipografia padrão - FEAT-013).
 */

import { useState, useEffect } from 'react'
import { X, Palette, Image as ImageIcon, Film, BookOpen, Check } from 'lucide-react'
import { mediaService } from '@slices/media/ui/services/media-service'
import type { MediaItem } from '@slices/media/contracts/media-contracts'
import {
  DEFAULT_GLOBAL_THEME,
  type GlobalThemeConfig,
  type ThemeBackgroundLayer,
} from '../../contracts/projector-contracts'
import { displayService } from '../services/display-service'

export interface ProjectionThemeModalProps {
  isOpen: boolean
  onClose: () => void
  globalTheme: GlobalThemeConfig
}

const FONT_OPTIONS = [
  {
    label: 'Inter (Padrão)',
    value: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  {
    label: 'Montserrat',
    value: '"Montserrat", Inter, sans-serif',
  },
  {
    label: 'Roboto',
    value: '"Roboto", "Segoe UI", sans-serif',
  },
  {
    label: 'Georgia',
    value: 'Georgia, "Times New Roman", serif',
  },
]

function BackgroundPicker({
  label,
  value,
  mediaItems,
  allowNoneLabel,
  onChange,
}: {
  label: string
  value: ThemeBackgroundLayer
  mediaItems: MediaItem[]
  allowNoneLabel: string
  onChange: (nextLayer: ThemeBackgroundLayer) => void
}) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-zinc-800/80 bg-zinc-900/35 p-3.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              onChange({ type: 'none', source: '', muted: true, loop: false })
            }
            className={`rounded px-2 py-0.5 text-[10px] font-medium border transition ${
              value.type === 'none'
                ? 'border-sky-400 bg-sky-950/40 text-sky-200'
                : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {allowNoneLabel}
          </button>
          <label className="flex items-center gap-1 rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[10px] text-zinc-300 cursor-pointer">
            <span>Cor Sólida</span>
            <input
              type="color"
              value={value.type === 'color' && value.source ? value.source : '#0F172A'}
              onChange={(event) =>
                onChange({
                  type: 'color',
                  source: event.target.value,
                  muted: true,
                  loop: false,
                })
              }
              className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
            />
          </label>
        </div>
      </div>

      {mediaItems.length === 0 ? (
        <p className="text-[11px] text-zinc-500 italic py-2">
          Importe imagens ou vídeos nas abas laterais para selecioná-los aqui.
        </p>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-36 overflow-y-auto pr-1">
          {mediaItems.map((item) => {
            const streamUrl = `/api/media/stream/${encodeURIComponent(item.id)}`
            const isSelected = value.source === streamUrl && value.type !== 'none'
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  onChange({
                    type: item.type === 'VIDEO' ? 'video' : 'image',
                    source: streamUrl,
                    loop: item.type === 'VIDEO',
                    muted: true,
                  })
                }
                className={`relative flex flex-col rounded-md overflow-hidden border text-left transition ${
                  isSelected
                    ? 'border-sky-400 ring-2 ring-sky-400/70'
                    : 'border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="relative h-12 w-full bg-black flex items-center justify-center overflow-hidden">
                  {item.type === 'IMAGE' ? (
                    <img
                      src={`/api/media/thumb/${encodeURIComponent(item.id)}`}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Film className="h-4 w-4 text-zinc-400" />
                  )}
                  <span className="absolute left-1 top-1 rounded bg-black/75 px-1 text-[8px] font-mono text-zinc-300">
                    {item.type === 'VIDEO' ? 'VÍDEO' : 'IMG'}
                  </span>
                  {isSelected && (
                    <span className="absolute right-1 bottom-1 rounded-full bg-sky-500 p-0.5 text-zinc-950">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                  )}
                </div>
                <span className="truncate px-1.5 py-1 text-[10px] text-zinc-300 bg-zinc-900">
                  {item.name}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

/**
 * Modal do Tema Global para configurar fundos padrão, fundo bíblico e tipografia (FEAT-013).
 *
 * @param props - Propriedades do modal de Tema Global.
 * @returns Elemento JSX do modal ou null quando fechado.
 */
export function ProjectionThemeModal({
  isOpen,
  onClose,
  globalTheme,
}: ProjectionThemeModalProps) {
  const [draft, setDraft] = useState<GlobalThemeConfig>(globalTheme)
  const [visualMedia, setVisualMedia] = useState<MediaItem[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    setDraft(globalTheme)
    setSavedNotice(false)
    mediaService
      .listMedia()
      .then((items) => setVisualMedia(items.filter((entry) => entry.type !== 'AUDIO')))
      .catch(() => setVisualMedia([]))
  }, [isOpen, globalTheme])

  if (!isOpen) return null

  const handleSave = async () => {
    setIsSaving(true)
    setSavedNotice(false)
    try {
      await displayService.saveGlobalTheme(draft)
      setSavedNotice(true)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
    >
      <div
        data-testid="projection-theme-modal"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-100 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/90 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-zinc-400" strokeWidth={1.75} />
            <div>
              <h2 className="text-sm font-semibold text-white">Tema Global da Projeção</h2>
              <p className="text-[11px] text-zinc-400">
                Fundo padrão para músicas sem fundo definido, leituras bíblicas e tipografia global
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

        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4 text-xs">
          <BackgroundPicker
            label="Fundo Padrão Global (Músicas & Textos sem Fundo)"
            value={draft.defaultBackground}
            mediaItems={visualMedia}
            allowNoneLabel="Padrão Escuro (#0F172A)"
            onChange={(defaultBackground) =>
              setDraft((prev) => ({ ...prev, defaultBackground }))
            }
          />

          <BackgroundPicker
            label="Fundo Específico para Leituras Bíblicas"
            value={
              draft.bibleBackground ?? {
                type: 'none',
                source: '',
                muted: true,
                loop: false,
              }
            }
            mediaItems={visualMedia}
            allowNoneLabel="Usar Fundo Global"
            onChange={(bibleBackground) =>
              setDraft((prev) => ({ ...prev, bibleBackground }))
            }
          />

          {/* Tipografia & Alinhamento Global */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-zinc-800/80 bg-zinc-900/35 p-3.5">
            <label className="flex flex-col gap-1">
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
                <ImageIcon className="h-3 w-3" />
                <span>Fonte Padrão</span>
              </span>
              <select
                value={draft.fontFamily}
                onChange={(event) => setDraft((prev) => ({ ...prev, fontFamily: event.target.value }))}
                className="rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
              >
                {FONT_OPTIONS.map((font) => (
                  <option key={font.label} value={font.value}>
                    {font.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
                <BookOpen className="h-3 w-3" />
                <span>Cor do Texto</span>
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={draft.textColor}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, textColor: event.target.value }))
                  }
                  className="h-7 w-10 rounded border border-zinc-800 bg-zinc-900 p-0.5 cursor-pointer"
                />
                <span className="font-mono text-[11px] text-zinc-300">{draft.textColor}</span>
              </div>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-zinc-400">Alinhamento Vertical</span>
              <select
                value={draft.alignment.vertical}
                onChange={(event) =>
                  setDraft((prev) => ({
                    ...prev,
                    alignment: {
                      ...prev.alignment,
                      vertical: event.target.value as 'top' | 'center' | 'bottom',
                    },
                  }))
                }
                className="rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
              >
                <option value="top">Superior</option>
                <option value="center">Centralizado</option>
                <option value="bottom">Inferior</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <div className="flex justify-between text-[11px] text-zinc-400">
                <span>Margem Segura Padrão</span>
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
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-zinc-800 bg-zinc-950 px-5 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDraft({ ...DEFAULT_GLOBAL_THEME })}
              className="text-[11px] text-zinc-400 hover:text-zinc-200 underline-offset-2 hover:underline"
            >
              Restaurar Padrões
            </button>
            {savedNotice && (
              <span className="text-[11px] text-emerald-400">Tema Global aplicado no telão.</span>
            )}
          </div>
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
              onClick={() => void handleSave()}
              className="rounded-md bg-zinc-100 hover:bg-white px-4 py-1.5 text-xs font-semibold text-zinc-950 transition disabled:opacity-50"
            >
              {isSaving ? 'Salvando...' : 'Salvar Tema Global'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
