/**
 * @module slices/pptx/ui/components/PptxFolderList
 * @description Grade de subpastas de apresentações PPTX/PDF com miniaturas espiando e drag-and-drop.
 */

import { FolderPreviewCard } from '@slices/media/ui/components/FolderPreviewCard';
import type { PptxPresentation } from '../../contracts/pptx-contracts';
import { collectPptxFolderPreviews } from '../hooks/pptx-files-helpers';

/** Propriedades da grade de subpastas do painel de apresentações PPTX/PDF. */
interface PptxFolderListProps {
  folders: string[];
  allDecks: PptxPresentation[];
  dropTargetFolder: string | null;
  onSelectFolder: (folderPath: string) => void;
  onDropTargetChange: (folderPath: string | null) => void;
  onFolderDropMove: (event: React.DragEvent, targetFolder: string) => void;
  onOpenFolderMenu: (folderPath: string, posX: number, posY: number) => void;
}

/**
 * Renderiza grade de 2 colunas com pastas de apresentações exibindo capas de slides espiando.
 */
export function PptxFolderList({
  folders,
  allDecks,
  dropTargetFolder,
  onSelectFolder,
  onDropTargetChange,
  onFolderDropMove,
  onOpenFolderMenu,
}: PptxFolderListProps) {
  return (
    <div className="grid grid-cols-1 gap-2 @[280px]:grid-cols-2">
      {folders.map(folderPath => {
        const folderName = folderPath.split('/').pop() || folderPath;
        const { itemCount, previews } = collectPptxFolderPreviews(allDecks, folderPath);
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
