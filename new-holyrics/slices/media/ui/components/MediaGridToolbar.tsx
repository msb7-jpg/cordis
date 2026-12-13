/**
 * @module slices/media/ui/components/MediaGridToolbar
 * @description Barra de filtros, busca, ações de pasta/upload e breadcrumb da grade de mídias.
 */

import type { RefObject } from 'react';
import { Film, Image as ImageIcon, Search, Upload, FolderPlus, FolderOpen, RefreshCw } from 'lucide-react';
import { RECOMMENDED_VIDEO_FORMAT_HINT } from '../../contracts/media-contracts';
import { resolveMediaAcceptTypes, type MediaGridFilterType } from '../hooks/media-grid-helpers';
import { MediaFolderBreadcrumbs } from './MediaFolderBreadcrumbs';

/** Propriedades da barra de ferramentas da grade de mídias. */
interface MediaGridToolbarProps {
  filterType: MediaGridFilterType;
  selectedType: MediaGridFilterType;
  onSelectType: (nextType: MediaGridFilterType) => void;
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

function MediaTypeFilterTabs({
  selectedType,
  onSelectType,
}: {
  selectedType: MediaGridFilterType;
  onSelectType: (nextType: MediaGridFilterType) => void;
}) {
  const isAll = selectedType === 'VISUAL' || selectedType === 'ALL';
  return (
    <div className="flex items-center gap-0.5 rounded-md bg-zinc-900 border border-zinc-800/80 p-0.5 text-xs">
      <button
        type="button"
        onClick={() => onSelectType('VISUAL')}
        className={`rounded-sm px-2 py-0.5 text-[10px] font-medium transition ${
          isAll ? 'bg-zinc-100 text-zinc-900' : 'text-zinc-400 hover:text-zinc-200'
        }`}
      >
        Todos
      </button>
      <button
        type="button"
        onClick={() => onSelectType('VIDEO')}
        className={`flex items-center gap-1 rounded-sm px-2 py-0.5 text-[10px] font-medium transition ${
          selectedType === 'VIDEO' ? 'bg-zinc-100 text-zinc-900' : 'text-zinc-400 hover:text-zinc-200'
        }`}
      >
        <Film className="h-3 w-3" strokeWidth={1.75} />
        <span>Vídeos</span>
      </button>
      <button
        type="button"
        onClick={() => onSelectType('IMAGE')}
        className={`flex items-center gap-1 rounded-sm px-2 py-0.5 text-[10px] font-medium transition ${
          selectedType === 'IMAGE' ? 'bg-zinc-100 text-zinc-900' : 'text-zinc-400 hover:text-zinc-200'
        }`}
      >
        <ImageIcon className="h-3 w-3" strokeWidth={1.75} />
        <span>Imagens</span>
      </button>
    </div>
  );
}

/**
 * Renderiza filtros de categoria, campo de busca, ações de diretório e breadcrumbs da grade de mídias.
 */
export function MediaGridToolbar({
  filterType,
  selectedType,
  onSelectType,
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
}: MediaGridToolbarProps) {
  const showTypeTabs = filterType === 'ALL' || filterType === 'VISUAL';
  const showBreadcrumbs = Boolean(currentFolder) || immediateChildFoldersCount > 0 || selectedCount > 0;
  const uploadTitle =
    selectedType === 'VIDEO' ? `Importar vídeos (${RECOMMENDED_VIDEO_FORMAT_HINT})` : 'Importar arquivos do computador';

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-zinc-800/80 bg-zinc-950 p-2 shrink-0">
        {showTypeTabs && <MediaTypeFilterTabs selectedType={selectedType} onSelectType={onSelectType} />}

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
            multiple
            accept={resolveMediaAcceptTypes(selectedType)}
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
            title={uploadTitle}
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
