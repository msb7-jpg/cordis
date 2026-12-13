/**
 * @module slices/media/ui/components/MediaContextDirectorySections
 * @description Seções de ações de espaço vazio (canvas) e pasta do menu de contexto de mídias.
 */

import { FolderPlus, FolderOpen, Upload, RefreshCw, Trash2, Pencil } from 'lucide-react';

/** Propriedades da seção de ações no espaço vazio (canvas) do menu de contexto. */
interface MediaContextCanvasSectionProps {
  currentFolder: string;
  onClose: () => void;
  onCreateFolder: () => void;
  onOpenLocalFolder: (folder?: string) => void;
  onImportFiles: () => void;
  onRescan: () => void;
}

/**
 * Renderiza ações de diretório para clique com botão direito no espaço vazio da grade.
 */
export function MediaContextCanvasSection({
  currentFolder,
  onClose,
  onCreateFolder,
  onOpenLocalFolder,
  onImportFiles,
  onRescan,
}: MediaContextCanvasSectionProps) {
  return (
    <>
      <button
        type="button"
        onClick={() => {
          onClose();
          onCreateFolder();
        }}
        className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-zinc-200 hover:bg-zinc-900"
      >
        <FolderPlus className="h-3.5 w-3.5 text-sky-400" strokeWidth={1.75} />
        <span>Nova Pasta (+ Pasta)</span>
      </button>
      <button
        type="button"
        onClick={() => {
          onClose();
          onOpenLocalFolder(currentFolder || undefined);
        }}
        className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-zinc-200 hover:bg-zinc-900"
      >
        <FolderOpen className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
        <span>Abrir Pasta Local no Explorador do SO</span>
      </button>
      <button
        type="button"
        onClick={() => {
          onClose();
          onImportFiles();
        }}
        className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-zinc-200 hover:bg-zinc-900"
      >
        <Upload className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
        <span>Importar Arquivos</span>
      </button>
      <button
        type="button"
        onClick={() => {
          onClose();
          onRescan();
        }}
        className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-zinc-200 hover:bg-zinc-900"
      >
        <RefreshCw className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
        <span>Reescanear Diretório</span>
      </button>
    </>
  );
}

/** Propriedades da seção de ações de pasta no menu de contexto. */
interface MediaContextFolderSectionProps {
  folderPath: string;
  onClose: () => void;
  onOpenLocalFolder: (folder?: string) => void;
  onRenameFolder?: (folderPath: string) => void;
  onDeleteFolder?: (folderPath: string) => void;
}

/**
 * Renderiza ações contextuais para uma subpasta (abrir no SO, renomear, excluir).
 */
export function MediaContextFolderSection({
  folderPath,
  onClose,
  onOpenLocalFolder,
  onRenameFolder,
  onDeleteFolder,
}: MediaContextFolderSectionProps) {
  return (
    <>
      <button
        type="button"
        onClick={() => {
          onClose();
          onOpenLocalFolder(folderPath);
        }}
        className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-zinc-200 hover:bg-zinc-900"
      >
        <FolderOpen className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
        <span>Abrir Pasta no Explorador do SO</span>
      </button>
      {onRenameFolder && (
        <button
          type="button"
          onClick={() => {
            onClose();
            onRenameFolder(folderPath);
          }}
          className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-zinc-200 hover:bg-zinc-900"
        >
          <Pencil className="h-3.5 w-3.5 text-amber-400" strokeWidth={1.75} />
          <span>Renomear Pasta</span>
        </button>
      )}
      {onDeleteFolder && (
        <button
          type="button"
          onClick={() => {
            onClose();
            onDeleteFolder(folderPath);
          }}
          className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-rose-300 hover:bg-rose-500/10"
        >
          <Trash2 className="h-3.5 w-3.5 text-rose-400" strokeWidth={1.75} />
          <span>Excluir Pasta</span>
        </button>
      )}
    </>
  );
}
