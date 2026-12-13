/**
 * @module slices/navigation/ui/components/ProjectionThemeModal
 * @description Modal de configuração do Tema Global da projeção (fundo padrão, fundo bíblico e tipografia padrão - FEAT-013).
 */

import { X, Palette, Image as ImageIcon, BookOpen } from 'lucide-react';
import type { GlobalThemeConfig } from '../../contracts/projector-contracts';
import { PROJECTION_FONT_FAMILIES } from '../hooks/projector-presets';
import { useProjectionThemeDraft } from '../hooks/useProjectionThemeDraft';
import { ThemeBackgroundPicker } from './ThemeBackgroundPicker';

/**
 * Propriedades do modal de Tema Global da projeção.
 */
interface ProjectionThemeModalProps {
  isOpen: boolean;
  onClose: () => void;
  globalTheme: GlobalThemeConfig;
}

/**
 * Modal do Tema Global para configurar fundos padrão, fundo bíblico e tipografia (FEAT-013).
 */
export function ProjectionThemeModal({ isOpen, onClose, globalTheme }: ProjectionThemeModalProps) {
  const { draft, visualMedia, isSaving, savedNotice, updateDraft, resetDefaults, saveTheme } = useProjectionThemeDraft(
    isOpen,
    globalTheme,
  );

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
    >
      <div
        data-testid="projection-theme-modal"
        onClick={event => event.stopPropagation()}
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
          <ThemeBackgroundPicker
            label="Fundo Padrão Global (Músicas & Textos sem Fundo)"
            value={draft.defaultBackground}
            mediaItems={visualMedia}
            allowNoneLabel="Padrão Escuro (#0F172A)"
            onChange={defaultBackground => updateDraft(prev => ({ ...prev, defaultBackground }))}
          />

          <ThemeBackgroundPicker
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
            onChange={bibleBackground => updateDraft(prev => ({ ...prev, bibleBackground }))}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-zinc-800/80 bg-zinc-900/35 p-3.5">
            <label className="flex flex-col gap-1">
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
                <ImageIcon className="h-3 w-3" />
                <span>Fonte Padrão</span>
              </span>
              <select
                value={draft.fontFamily}
                onChange={event => updateDraft(prev => ({ ...prev, fontFamily: event.target.value }))}
                className="rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
              >
                {PROJECTION_FONT_FAMILIES.map(font => (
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
                  onChange={event => updateDraft(prev => ({ ...prev, textColor: event.target.value }))}
                  className="h-7 w-10 rounded border border-zinc-800 bg-zinc-900 p-0.5 cursor-pointer"
                />
                <span className="font-mono text-[11px] text-zinc-300">{draft.textColor}</span>
              </div>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-zinc-400">Alinhamento Vertical</span>
              <select
                value={draft.alignment.vertical}
                onChange={event =>
                  updateDraft(prev => ({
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
                <span className="font-mono tabular-nums text-zinc-200">{draft.safeAreaMarginPercent}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={20}
                step={1}
                value={draft.safeAreaMarginPercent}
                onChange={event =>
                  updateDraft(prev => ({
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
              onClick={resetDefaults}
              className="text-[11px] text-zinc-400 hover:text-zinc-200 underline-offset-2 hover:underline"
            >
              Restaurar Padrões
            </button>
            {savedNotice && <span className="text-[11px] text-emerald-400">Tema Global aplicado no telão.</span>}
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
              onClick={() => void saveTheme()}
              className="rounded-md bg-zinc-100 hover:bg-white px-4 py-1.5 text-xs font-semibold text-zinc-950 transition disabled:opacity-50"
            >
              {isSaving ? 'Salvando...' : 'Salvar Tema Global'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
