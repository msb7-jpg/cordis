/**
 * @module slices/media/ui/components/MediaVirtualizedRows
 * @description Grade virtualizada unificada de 2 colunas (pastas e arquivos juntos, sem espaço vazio) usando `VirtualizedRows`.
 */

import { LibraryGrid } from '@ui/components/ui/library-grid';
import { VirtualizedRows } from '@ui/components/ui/virtualized-rows';
import type { VirtualRowItem } from '@ui/core/hooks/useFixedRowVirtualizer';
import type { MediaItem } from '../../../contracts/media-contracts';
import { collectMediaFolderPreviews, type MediaGridFilterType } from '../../utils/media-grid-helpers';
import type { MediaGridCell } from '../../utils/media-unified-rows';
import { FolderPreviewCard } from './FolderPreviewCard';
import { MediaGridCard } from './MediaGridCard';

/** Callbacks de interação com células de pasta na grade unificada. */
interface FolderCellHandlers {
  allMedia: MediaItem[];
  selectedType: MediaGridFilterType;
  dropTargetFolder: string | null;
  onSelectFolder: (folderPath: string) => void;
  onDropTargetChange: (folderPath: string | null) => void;
  onFolderDropMove: (event: React.DragEvent, targetFolder: string) => void;
  onOpenFolderMenu: (folderPath: string, posX: number, posY: number) => void;
}

/** Propriedades da grade virtualizada unificada de linhas de mídia e pastas. */
interface MediaVirtualizedRowsProps {
  totalSize: number;
  virtualItems: VirtualRowItem[];
  gridRows: MediaGridCell[][];
  folderHandlers: FolderCellHandlers;
}

/**
 * Renderiza somente as linhas visíveis da grade unificada de pastas e mídias sem animações de layout no scroll.
 */
export function MediaVirtualizedRows({ totalSize, virtualItems, gridRows, folderHandlers }: MediaVirtualizedRowsProps) {
  return (
    <VirtualizedRows
      totalSize={totalSize}
      virtualItems={virtualItems}
      renderRow={virtualRow => {
        const pair = gridRows[virtualRow.index] ?? [];
        return (
          <LibraryGrid padding="bottom-sm">
            {pair.map(cell => {
              if (cell.kind === 'folder') {
                const { folderPath } = cell;
                const folderName = folderPath.split('/').pop() || folderPath;
                const { itemCount, previews } = collectMediaFolderPreviews(
                  folderHandlers.allMedia,
                  folderPath,
                  folderHandlers.selectedType,
                );
                return (
                  <FolderPreviewCard
                    key={`folder:${folderPath}`}
                    name={folderName}
                    itemCount={itemCount}
                    previews={previews}
                    isDropTarget={folderHandlers.dropTargetFolder === folderPath}
                    onSelect={() => folderHandlers.onSelectFolder(folderPath)}
                    onDragOver={event => {
                      if (event.dataTransfer.types.includes('application/cordis-move-ids')) {
                        event.preventDefault();
                        event.stopPropagation();
                        folderHandlers.onDropTargetChange(folderPath);
                      }
                    }}
                    onDragLeave={() => folderHandlers.onDropTargetChange(null)}
                    onDrop={event => folderHandlers.onFolderDropMove(event, folderPath)}
                    onContextMenu={event => {
                      event.preventDefault();
                      event.stopPropagation();
                      folderHandlers.onOpenFolderMenu(folderPath, event.clientX, event.clientY);
                    }}
                  />
                );
              }
              return (
                <div key={cell.item.id} className="pt-2" data-testid="media-grid-item-slot">
                  <MediaGridCard item={cell.item} />
                </div>
              );
            })}
          </LibraryGrid>
        );
      }}
    />
  );
}
