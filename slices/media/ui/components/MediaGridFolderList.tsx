/**
 * @module slices/media/ui/components/MediaGridFolderList
 * @description Grade compacta de subpastas filhas com suporte a drag-and-drop e menu de contexto.
 */

import { Folder } from '@ui/components/ui/icons';
import { ListItem } from '@ui/components/ui/list-item';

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
          <ListItem
            key={folderPath}
            variant="bordered"
            size="sm"
            active={dropTargetFolder === folderPath}
            onSelect={() => onSelectFolder(folderPath)}
            onDragOver={event => {
              if (event.dataTransfer.types.includes('application/cordis-move-ids')) {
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
            className="h-9"
          >
            <Folder className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
            <span className="truncate text-xs font-medium text-foreground-secondary">{folderName}</span>
          </ListItem>
        );
      })}
    </div>
  );
}
