/**
 * @module slices/media/ui/components/MediaFolderBreadcrumbs
 * @description Barra de navegação breadcrumb de subpastas com suporte a soltar itens arrastados.
 */

import { ChevronRight } from 'lucide-react';

/** Propriedades da barra de breadcrumbs de pastas de mídia. */
interface MediaFolderBreadcrumbsProps {
  currentFolder: string;
  onSelectFolder: (folder: string) => void;
  selectedCount: number;
  dropTargetFolder: string | null;
  onDropTargetChange: (folder: string | null) => void;
  onFolderDropMove: (event: React.DragEvent, targetFolder: string) => void;
}

/**
 * Renderiza trilha clicável de pastas e contador de itens selecionados.
 */
export function MediaFolderBreadcrumbs({
  currentFolder,
  onSelectFolder,
  selectedCount,
  dropTargetFolder,
  onDropTargetChange,
  onFolderDropMove,
}: MediaFolderBreadcrumbsProps) {
  const breadcrumbs = currentFolder ? currentFolder.split('/') : [];

  return (
    <div className="flex items-center justify-between gap-2 border-b border-zinc-800/80 bg-zinc-900/50 px-2.5 py-1 text-[10px] text-zinc-400 shrink-0">
      <div className="flex items-center gap-1 overflow-x-auto">
        <button
          type="button"
          onClick={() => onSelectFolder('')}
          onDragOver={event => {
            if (event.dataTransfer.types.includes('application/lumen-move-ids')) {
              event.preventDefault();
              onDropTargetChange('');
            }
          }}
          onDragLeave={() => onDropTargetChange(null)}
          onDrop={event => onFolderDropMove(event, '')}
          className={`rounded px-1 hover:text-zinc-200 transition ${
            dropTargetFolder === ''
              ? 'ring-1 ring-sky-400 bg-zinc-800 text-zinc-100'
              : !currentFolder
                ? 'text-zinc-200 font-semibold'
                : ''
          }`}
        >
          Raiz
        </button>
        {breadcrumbs.map((segment, index) => {
          const path = breadcrumbs.slice(0, index + 1).join('/');
          return (
            <span key={path} className="flex items-center gap-1 shrink-0">
              <ChevronRight className="h-2.5 w-2.5 text-zinc-600" />
              <button
                type="button"
                onClick={() => onSelectFolder(path)}
                onDragOver={event => {
                  if (event.dataTransfer.types.includes('application/lumen-move-ids')) {
                    event.preventDefault();
                    onDropTargetChange(path);
                  }
                }}
                onDragLeave={() => onDropTargetChange(null)}
                onDrop={event => onFolderDropMove(event, path)}
                className={`rounded px-1 hover:text-zinc-200 transition ${
                  dropTargetFolder === path
                    ? 'ring-1 ring-sky-400 bg-zinc-800 text-zinc-100'
                    : path === currentFolder
                      ? 'text-zinc-200 font-semibold'
                      : ''
                }`}
              >
                {segment}
              </button>
            </span>
          );
        })}
      </div>
      {selectedCount > 0 && <span className="shrink-0 font-mono text-[10px] text-sky-400">{selectedCount} sel.</span>}
    </div>
  );
}
