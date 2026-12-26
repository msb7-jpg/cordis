/**
 * @module slices/media/ui/components/MediaGridFolderList
 * @description Grade compacta de subpastas filhas com miniaturas espiando, drag-and-drop e menu de contexto.
 */

import type { MediaItem } from '../../contracts/media-contracts';
import { collectMediaFolderPreviews, type MediaGridFilterType } from '../hooks/media-grid-helpers';
import { FolderPreviewCard } from './FolderPreviewCard';

/** Propriedades da grade de subpastas filhas na grade de mídias. */
interface MediaGridFolderListProps {
  folders: string[];
  allMedia: MediaItem[];
  selectedType: MediaGridFilterType;
  dropTargetFolder: string | null;
  onSelectFolder: (folderPath: string) => void;
  onDropTargetChange: (folderPath: string | null) => void;
  onFolderDropMove: (event: React.DragEvent, targetFolder: string) => void;
  onOpenFolderMenu: (folderPath: string, posX: number, posY: number) => void;
}

/**
 * Renderiza grade de 2 colunas com subpastas clicáveis mostrando previews do conteúdo interno.
 */
export function MediaGridFolderList({
  folders,
  allMedia,
  selectedType,
  dropTargetFolder,
  onSelectFolder,
  onDropTargetChange,
  onFolderDropMove,
  onOpenFolderMenu,
}: MediaGridFolderListProps) {
  return (
    <div className="grid grid-cols-1 gap-2 @[280px]:grid-cols-2">
      {folders.map(folderPath => {
        const folderName = folderPath.split('/').pop() || folderPath;
        const { itemCount, previews } = collectMediaFolderPreviews(allMedia, folderPath, selectedType);
        return (
          <FolderPreviewCard
            key={folderPath}
            name={folderName}
            itemCount={itemCount}
            previews={previews}
            isDropTarget={dropTargetFolder === folderPath}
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
          />
        );
      })}
    </div>
  );
}
