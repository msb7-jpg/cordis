/**
 * @module slices/pptx/ui/components/PptxFilesToolbar
 * @description Barra de ferramentas e breadcrumb de pastas para o painel de apresentações PPTX/PDF.
 */

import type { RefObject } from 'react';
import { Search, FolderPlus, FolderOpen, RefreshCw, Upload } from 'lucide-react';
import { MediaFolderBreadcrumbs } from '@slices/media/ui/components/MediaFolderBreadcrumbs';

/** Propriedades da barra de ferramentas do painel de arquivos PPTX/PDF. */
interface PptxFilesToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  currentFolder: string;
  onSelectFolder: (folder: string) => void;
  immediateChildFoldersCount: number;
  selectedCount: number;
  isUploading: boolean;
  dropTargetFolder: string | null;
  onDropTargetChange: (folder: string | null) => void;
  onFolderDropMove: (event: React.DragEvent, targetFolder: string) => void;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onUploadFiles: (files: FileList) => void;
  onCreateFolder: () => void;
  onOpenLocalFolder: () => void;
  onRescan: () => void;
}

/**
 * Renderiza barra de busca, ações de pasta/importação e navegação breadcrumb de apresentações.
 */
export function PptxFilesToolbar({
  searchQuery,
  onSearchChange,
  currentFolder,
  onSelectFolder,
  immediateChildFoldersCount,
  selectedCount,
  isUploading,
  dropTargetFolder,
  onDropTargetChange,
  onFolderDropMove,
  fileInputRef,
  onUploadFiles,
  onCreateFolder,
  onOpenLocalFolder,
  onRescan,
}: PptxFilesToolbarProps) {
  const showBreadcrumbs = Boolean(currentFolder) || immediateChildFoldersCount > 0 || selectedCount > 0;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-zinc-800/80 bg-zinc-950 p-2 shrink-0">
        <div className="relative flex-1 min-w-[90px]">
          <Search className="absolute left-2 top-1.5 h-3 w-3 text-zinc-400" />
          <input
            type="text"
            placeholder="Filtrar..."
            value={searchQuery}
            onChange={event => onSearchChange(event.target.value)}
            className="w-full rounded-md bg-zinc-900 border border-zinc-800 pl-6 pr-2 py-1 text-[11px] text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-600"
          />
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onCreateFolder}
            title="Nova Pasta"
            className="rounded-md bg-zinc-900 border border-zinc-800 p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 transition"
          >
            <FolderPlus className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={onOpenLocalFolder}
            title="Abrir Pasta Local no Explorador do Computador"
            className="rounded-md bg-zinc-900 border border-zinc-800 p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 transition"
          >
            <FolderOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={onRescan}
            title="Atualizar / Reescanear Pasta"
            className="rounded-md bg-zinc-900 border border-zinc-800 p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 transition"
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pptx,.pdf"
            multiple
            className="hidden"
            onChange={event => {
              if (event.target.files?.length) {
                onUploadFiles(event.target.files);
                event.target.value = '';
              }
            }}
          />
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            title="Importar arquivos .pptx ou .pdf"
            className="flex items-center gap-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 px-2.5 py-1 text-[11px] font-medium text-zinc-200 transition shrink-0"
          >
            <Upload className="h-3 w-3 text-zinc-400" strokeWidth={1.75} />
            <span>{isUploading ? 'Enviando...' : 'Importar'}</span>
          </button>
        </div>
      </div>

      {showBreadcrumbs && (
        <MediaFolderBreadcrumbs
          currentFolder={currentFolder}
          onSelectFolder={onSelectFolder}
          selectedCount={selectedCount}
          dropTargetFolder={dropTargetFolder}
          onDropTargetChange={onDropTargetChange}
          onFolderDropMove={onFolderDropMove}
        />
      )}
    </>
  );
}
