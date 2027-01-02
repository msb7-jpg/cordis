/**
 * @module slices/media/ui/components/MediaVirtualizedRows
 * @description Grade virtualizada unificada de 2 colunas (pastas e arquivos juntos, sem espaço vazio) com animação suave.
 */

import { LibraryGrid } from '@ui/components/ui/library-grid';
import { LayoutGridItem } from '@ui/components/ui/motion/layout-grid-item';
import type { MediaItem } from '../../../contracts/media-contracts';
import { collectMediaFolderPreviews, type MediaGridFilterType } from '../../utils/media-grid-helpers';
import type { VirtualRowItem } from '../../hooks/useFixedRowVirtualizer';
import { FolderPreviewCard } from './FolderPreviewCard';
import { MediaGridCard } from './MediaGridCard';

import type { MediaGridCell } from '../../utils/media-unified-rows';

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
 * Renderiza somente as linhas visíveis da grade unificada de pastas e mídias com reorganização suave.
 */
export function MediaVirtualizedRows({ totalSize, virtualItems, gridRows, folderHandlers }: MediaVirtualizedRowsProps) {
  return (
    <div style={{ height: `${totalSize}px`, width: '100%', position: 'relative' }}>
      {virtualItems.map(virtualRow => {
        const pair = gridRows[virtualRow.index] ?? [];
        return (
          <LibraryGrid
            key={virtualRow.index}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              transform: `translateY(${virtualRow.start}px)`,
            }}
            padding="bottom-sm"
          >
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
                  <LayoutGridItem key={`folder:${folderPath}`} layoutKey={`media-folder:${folderPath}`}>
                    <FolderPreviewCard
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
                  </LayoutGridItem>
                );
              }
              return (
                <LayoutGridItem key={cell.item.id} layoutKey={`media-item:${cell.item.id}`}>
                  <div className="pt-2" data-testid="media-grid-item-slot">
                    <MediaGridCard item={cell.item} />
                  </div>
                </LayoutGridItem>
              );
            })}
          </LibraryGrid>
        );
      })}
    </div>
  );
}
