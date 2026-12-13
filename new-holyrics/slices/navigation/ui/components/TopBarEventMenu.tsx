/**
 * @module slices/navigation/ui/components/TopBarEventMenu
 * @description Menu suspenso e editor inline do título e ações de roteiro do culto atual.
 */

import type { RefObject } from 'react';
import { Check, ChevronDown, Pencil, Download, Upload, FilePlus2 } from 'lucide-react';

const ENTER_KEY = 'Enter' as const;
const ESCAPE_KEY = 'Escape' as const;

/**
 * Propriedades do menu e editor de título do culto na barra superior.
 */
interface TopBarEventMenuProps {
  eventTitle: string;
  isEditingTitle: boolean;
  draftTitle: string;
  isMenuOpen: boolean;
  menuRef: RefObject<HTMLDivElement | null>;
  importInputRef: RefObject<HTMLInputElement | null>;
  onDraftTitleChange: (value: string) => void;
  onStartEditingTitle: () => void;
  onCancelEditingTitle: () => void;
  onCommitTitle: () => void;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
  onExportLiturgy?: () => void;
  onImportLiturgy?: (file: File) => void;
  onNewLiturgy?: () => void;
}

/**
 * Renderiza o seletor/editor do nome do culto e as ações de exportação, importação e novo roteiro.
 */
export function TopBarEventMenu({
  eventTitle,
  isEditingTitle,
  draftTitle,
  isMenuOpen,
  menuRef,
  importInputRef,
  onDraftTitleChange,
  onStartEditingTitle,
  onCancelEditingTitle,
  onCommitTitle,
  onToggleMenu,
  onCloseMenu,
  onExportLiturgy,
  onImportLiturgy,
  onNewLiturgy,
}: TopBarEventMenuProps) {
  if (isEditingTitle) {
    return (
      <input
        type="text"
        value={draftTitle}
        autoFocus
        onChange={event => onDraftTitleChange(event.target.value)}
        onBlur={onCommitTitle}
        onKeyDown={event => {
          if (event.key === ENTER_KEY) onCommitTitle();
          if (event.key === ESCAPE_KEY) onCancelEditingTitle();
        }}
        className="rounded-md bg-zinc-900 px-2 py-0.5 text-xs font-medium text-zinc-100 outline-none ring-1 ring-zinc-600 w-48"
      />
    );
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={onToggleMenu}
        title="Gerenciar roteiro do culto atual (Renomear, Exportar, Importar, Novo)"
        className="group flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold text-zinc-100 hover:bg-zinc-900 transition truncate max-w-[240px]"
      >
        <span className="truncate">{eventTitle}</span>
        <span
          className="flex items-center gap-1 text-[10px] font-normal text-zinc-500 shrink-0"
          title="Roteiro salvo automaticamente"
        >
          <Check className="h-3 w-3" />
        </span>
        <ChevronDown className="h-3 w-3 text-zinc-400 shrink-0" />
      </button>

      <input
        ref={importInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={event => {
          const file = event.target.files?.[0];
          if (file) {
            onImportLiturgy?.(file);
          }
          event.target.value = '';
        }}
      />

      {isMenuOpen && (
        <div className="absolute left-0 mt-1.5 w-56 rounded-lg border border-zinc-800 bg-zinc-900 py-1 shadow-xl z-50">
          <button
            type="button"
            onClick={onStartEditingTitle}
            className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-xs text-zinc-200 hover:bg-zinc-800"
          >
            <Pencil className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
            <span>Renomear Culto</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onCloseMenu();
              onExportLiturgy?.();
            }}
            className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-xs text-zinc-200 hover:bg-zinc-800"
          >
            <Download className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
            <span>Exportar Roteiro (.json)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onCloseMenu();
              importInputRef.current?.click();
            }}
            className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-xs text-zinc-200 hover:bg-zinc-800"
          >
            <Upload className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
            <span>Importar Roteiro (.json)</span>
          </button>
          <div className="my-1 border-t border-zinc-800" />
          <button
            type="button"
            onClick={() => {
              onCloseMenu();
              onNewLiturgy?.();
            }}
            className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-xs text-red-400 hover:bg-red-500/10"
          >
            <FilePlus2 className="h-3.5 w-3.5 text-red-400" strokeWidth={1.75} />
            <span>Novo Culto (Limpar Roteiro)</span>
          </button>
        </div>
      )}
    </div>
  );
}
