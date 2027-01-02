/**
 * @module slices/pptx/ui/components/PptxVirtualizedRows
 * @description Grade virtualizada unificada de 2 colunas para pastas e apresentações PPTX/PDF.
 */

import { FolderPreviewCard } from '@slices/media/ui/components/grid/FolderPreviewCard';
import { LibraryGrid } from '@ui/components/ui/library-grid';
import { VirtualizedRows } from '@ui/components/ui/virtualized-rows';
import { useFixedRowVirtualizer } from '@ui/core/hooks/useFixedRowVirtualizer';
import { chunkIntoRows } from '@ui/core/utils/chunk-rows';
import type { RefObject } from 'react';
import type { PptxPresentation } from '../../../contracts/pptx-contracts';
import type { PptxContextMenuState } from '../../hooks/usePptxFilesController';
import { collectPptxFolderPreviews } from '../../utils/pptx-files-helpers';
import type { PptxDeckRenderState, PptxSlideProgress } from '../../types/pptx-files-types';
import { PptxDeckRow } from '../deck/PptxDeckRow';

type PptxGridCell = { kind: 'folder'; folderPath: string } | { kind: 'deck'; deck: PptxPresentation };

const PPTX_VIRTUAL_ROW_HEIGHT_PX = 112;

/** Estado e callbacks de interação com células de pasta. */
interface PptxFolderCellHandlers {
  folders: string[];
  dropTargetFolder: string | null;
  onSelectFolder: (folderPath: string) => void;
  onDropTargetChange: (folderPath: string | null) => void;
  onFolderDropMove: (event: React.DragEvent, targetFolder: string) => void;
}

/** Estado e callbacks de seleção e abertura de apresentações. */
interface PptxDeckCellHandlers {
  selectedIds: Set<string>;
  isMarqueeActive: boolean;
  isSelected: (deckId: string) => boolean;
  getDeckRenderInfo: (deckId: string) => { state: PptxDeckRenderState; slideProgress?: PptxSlideProgress };
  onItemClick: (deckId: string, event: React.MouseEvent) => { handledAsMultiSelect: boolean };
  onSelectDeck?: (deck: PptxPresentation) => void;
  onProjectDeck?: (deck: PptxPresentation) => void;
}

/** Propriedades da grade virtualizada de pastas e apresentações. */
interface PptxVirtualizedRowsProps {
  scrollContainerRef: RefObject<HTMLElement | null>;
  allDecks: PptxPresentation[];
  filteredDecks: PptxPresentation[];
  folderHandlers: PptxFolderCellHandlers;
  deckHandlers: PptxDeckCellHandlers;
  onSetContextMenu: (menu: PptxContextMenuState) => void;
}

/**
 * Renderiza apenas as linhas visíveis da grade de pastas e apresentações PPTX/PDF.
 */
export function PptxVirtualizedRows({
  scrollContainerRef,
  allDecks,
  filteredDecks,
  folderHandlers,
  deckHandlers,
  onSetContextMenu,
}: PptxVirtualizedRowsProps) {
  const cells: PptxGridCell[] = [
    ...folderHandlers.folders.map((folderPath): PptxGridCell => ({ kind: 'folder', folderPath })),
    ...filteredDecks.map((deck): PptxGridCell => ({ kind: 'deck', deck })),
  ];
  const gridRows = chunkIntoRows(cells, 2);
  const { totalSize, virtualItems } = useFixedRowVirtualizer(
    gridRows.length,
    PPTX_VIRTUAL_ROW_HEIGHT_PX,
    3,
    scrollContainerRef,
  );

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
                const folderName = cell.folderPath.split('/').pop() || cell.folderPath;
                const { itemCount, previews } = collectPptxFolderPreviews(allDecks, cell.folderPath);
                return (
                  <FolderPreviewCard
                    key={`folder:${cell.folderPath}`}
                    name={folderName}
                    itemCount={itemCount}
                    previews={previews}
                    isDropTarget={folderHandlers.dropTargetFolder === cell.folderPath}
                    onSelect={() => folderHandlers.onSelectFolder(cell.folderPath)}
                    onDragOver={event => {
                      if (event.dataTransfer.types.includes('application/cordis-move-ids')) {
                        event.preventDefault();
                        event.stopPropagation();
                        folderHandlers.onDropTargetChange(cell.folderPath);
                      }
                    }}
                    onDragLeave={() => folderHandlers.onDropTargetChange(null)}
                    onDrop={event => folderHandlers.onFolderDropMove(event, cell.folderPath)}
                    onContextMenu={event => {
                      event.preventDefault();
                      event.stopPropagation();
                      onSetContextMenu({
                        mode: 'folder',
                        posX: event.clientX,
                        posY: event.clientY,
                        folderPath: cell.folderPath,
                      });
                    }}
                  />
                );
              }
              const { deck } = cell;
              const renderInfo = deckHandlers.getDeckRenderInfo(deck.id);
              return (
                <PptxDeckRow
                  key={deck.id}
                  deck={deck}
                  isDeckSelected={deckHandlers.isSelected(deck.id)}
                  renderState={renderInfo.state}
                  slideProgress={renderInfo.slideProgress}
                  selectedIds={deckHandlers.selectedIds}
                  filteredDecks={filteredDecks}
                  isMarqueeActive={deckHandlers.isMarqueeActive}
                  onItemClick={deckHandlers.onItemClick}
                  onSelectDeck={deckHandlers.onSelectDeck}
                  onProjectDeck={deckHandlers.onProjectDeck}
                  onOpenContextMenu={(posX, posY, isBatch) => {
                    onSetContextMenu(isBatch ? { mode: 'batch', posX, posY } : { mode: 'item', posX, posY, deck });
                  }}
                />
              );
            })}
          </LibraryGrid>
        );
      }}
    />
  );
}
