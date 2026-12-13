/**
 * @module slices/media/ui/components/MediaGridFolderList
 * @description Grade compacta de subpastas filhas com suporte a drag-and-drop e menu de contexto.
 */

import { Folder } from 'lucide-react';

/** Propriedades da grade de subpastas filhas na grade de mídias. */
interface MediaGridFolderListProps {
  folders: string[];
  dropTargetFolder: string | null;
  onSelectFolder: (folderPath: string) => void;
  onDropTargetChange: (folderPath: string | null) => void;
  onFolderDropMove: (event: React.DragEvent, targetFolder: string) => void;
  onOpenFolderMenu: (folderPath: string, posX: number, posY: number) => void;
}

/**
 * Renderiza grade de 2 colunas com subpastas clicáveis e receptivas a arraste de itens.
 */
export function MediaGridFolderList({
  folders,
  dropTargetFolder,
  onSelectFolder,
  onDropTargetChange,
  onFolderDropMove,
  onOpenFolderMenu,
}: MediaGridFolderListProps) {
  return (
    <div className="grid grid-cols-2 gap-1.5">
      {folders.map(folderPath => {
        const folderName = folderPath.split('/').pop() || folderPath;
        return (
          <div
            key={folderPath}
            onClick={() => onSelectFolder(folderPath)}
            onDragOver={event => {
              if (event.dataTransfer.types.includes('application/lumen-move-ids')) {
                event.preventDefault();
                event.stopPropagation();
                onDropTargetChange(folderPath);
              }
            }}
            onDragLeave={() => onDropTargetChange(null)}
            onDrop={event => onFolderDropMove(event, folderPath)}
            onContextMenu={event => {
              event.preventDefault();
              event.stopPropagation();
              onOpenFolderMenu(folderPath, event.clientX, event.clientY);
            }}
            className={`flex h-9 items-center gap-2 rounded-md px-2.5 cursor-pointer border transition ${
              dropTargetFolder === folderPath
                ? 'bg-sky-950/40 border-sky-400 ring-1 ring-sky-400'
                : 'bg-zinc-900/70 hover:bg-zinc-800/80 border-zinc-800/80'
            }`}
          >
            <Folder className="h-3.5 w-3.5 text-zinc-400 shrink-0" strokeWidth={1.75} />
            <span className="truncate text-xs font-medium text-zinc-200">{folderName}</span>
          </div>
        );
      })}
    </div>
  );
}
