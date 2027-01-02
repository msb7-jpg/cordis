/**
 * @module slices/pptx/ui/components/PptxFilesPanel
 * @description Painel padronizado de Apresentações e PDFs com busca, pastas reais em disco, seleção em lote (Marquee), prévia em lightbox, menu de contexto rico e abertura no SO (FEAT-006..008).
 */

import { useSignal } from '@preact/signals-react';
import { LibraryGrid } from '@ui/components/ui/library-grid';
import { MarqueeSelectionBox } from '@ui/components/ui/marquee-selection-box';
import { LayoutGridItem } from '@ui/components/ui/motion/layout-grid-item';
import { PresencePanel, type PresenceDirection } from '@ui/components/ui/motion/presence-primitives';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { Surface } from '@ui/components/ui/surface';
import type { PptxPresentation } from '../../../contracts/pptx-contracts';
import { PptxFilesContextMenu } from './PptxFilesContextMenu';
import { isInternalCordisDrag } from '@slices/media/ui/utils/media-grid-card-helpers';
import { usePptxFilesController } from '../../hooks/usePptxFilesController';
import { PptxFilesToolbar } from './PptxFilesToolbar';
import { PptxDeckRow } from '../deck/PptxDeckRow';
import { PptxFilesStatusView } from './PptxFilesStatusView';
import { PptxPreviewModal } from '../deck/PptxPreviewModal';
import { PptxRenderProgressBar } from './PptxRenderProgressBar';
import { pptxRenderProgressStore } from '../../store/pptx-render-progress-store';
import { useSyncExternalStore } from 'react';
import { collectPptxFolderPreviews } from '../../utils/pptx-files-helpers';
import { FolderPreviewCard } from '@slices/media/ui/components/grid/FolderPreviewCard';

/** Propriedades do painel de arquivos PPTX e PDF. */
interface PptxFilesPanelProps {
  onSelectDeck?: (deck: PptxPresentation) => void;
  onProjectDeck?: (deck: PptxPresentation) => void;
  onAddToLiturgy?: (deck: PptxPresentation) => void;
  contentDirection?: PresenceDirection;
}

/**
 * Painel de arquivos (.pptx / .pdf) padronizado com persistência real em `assets/media/files/`.
 */
export function PptxFilesPanel({
  onSelectDeck,
  onProjectDeck,
  onAddToLiturgy,
  contentDirection = 'none',
}: PptxFilesPanelProps) {
  const { fileInputRef, scrollContainerRef, ...controller } = usePptxFilesController();
  const previewDeck = useSignal<PptxPresentation | null>(null);
  const renderProgress = useSyncExternalStore(pptxRenderProgressStore.subscribe, pptxRenderProgressStore.getSnapshot);
  const isEmpty = controller.immediateChildFolders.length === 0 && controller.filteredDecks.length === 0;

  return (
    <Surface
      tone="canvas"
      radius="md"
      overflow="hidden"
      onDragOver={event => event.preventDefault()}
      onDrop={event => {
        if (isInternalCordisDrag(event.dataTransfer)) return;
        if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
          event.preventDefault();
          void controller.handleUploadFiles(event.dataTransfer.files);
        }
      }}
      className="relative flex flex-1 min-h-0 flex-col select-none"
    >
      <PptxFilesToolbar
        state={{
          searchQuery: controller.searchQuery,
          currentFolder: controller.currentFolder,
          immediateChildFoldersCount: controller.immediateChildFolders.length,
          selectedCount: controller.selectedIds.size,
          isUploading: controller.isUploading,
          dropTargetFolder: controller.dropTargetFolder,
          fileInputRef,
        }}
        actions={{
          onSearchChange: controller.setSearchQuery,
          onSelectFolder: controller.setCurrentFolder,
          onDropTargetChange: controller.setDropTargetFolder,
          onFolderDropMove: controller.handleFolderDropMove,
          onUploadFiles: files => void controller.handleUploadFiles(files),
          onCreateFolder: () => void controller.handleCreateFolder(),
          onOpenLocalFolder: () => void controller.handleOpenLocalFolder(),
          onRescan: () => void controller.handleRescan(),
          onClearSelection: controller.clearSelection,
        }}
      />

      <PptxRenderProgressBar />

      <ScrollArea
        viewportRef={scrollContainerRef}
        data-testid="pptx-files-scroll-canvas"
        onPointerDown={controller.handlePointerDown}
        onContextMenu={event => {
          event.preventDefault();
          event.stopPropagation();
          controller.setContextMenu({
            mode: controller.selectedIds.size > 1 ? 'batch' : 'canvas',
            posX: event.clientX,
            posY: event.clientY,
          });
        }}
        className="relative flex-1 min-h-0"
      >
        <div className="relative min-h-full p-2.5">
          <PresencePanel
            contentKey="ARQUIVOS"
            direction={contentDirection}
            distance={12}
            speed="fast"
            mode="enter-only"
            className="flex min-h-full flex-col"
          >
            {controller.isLoading ? (
              <PptxFilesStatusView
                mode="loading"
                onRetry={controller.retryLoad}
                onImportClick={controller.openFilePicker}
              />
            ) : controller.isError ? (
              <PptxFilesStatusView
                mode="error"
                onRetry={controller.retryLoad}
                onImportClick={controller.openFilePicker}
              />
            ) : isEmpty ? (
              <PptxFilesStatusView
                mode="empty"
                onRetry={controller.retryLoad}
                onImportClick={controller.openFilePicker}
              />
            ) : (
              <LibraryGrid>
                {!controller.searchQuery &&
                  controller.immediateChildFolders.map(folderPath => {
                    const folderName = folderPath.split('/').pop() || folderPath;
                    const { itemCount, previews } = collectPptxFolderPreviews(controller.allDecks, folderPath);
                    return (
                      <LayoutGridItem key={`folder:${folderPath}`} layoutKey={`pptx-folder:${folderPath}`}>
                        <FolderPreviewCard
                          name={folderName}
                          itemCount={itemCount}
                          previews={previews}
                          isDropTarget={controller.dropTargetFolder === folderPath}
                          onSelect={() => controller.setCurrentFolder(folderPath)}
                          onDragOver={event => {
                            if (event.dataTransfer.types.includes('application/cordis-move-ids')) {
                              event.preventDefault();
                              event.stopPropagation();
                              controller.setDropTargetFolder(folderPath);
                            }
                          }}
                          onDragLeave={() => controller.setDropTargetFolder(null)}
                          onDrop={event => controller.handleFolderDropMove(event, folderPath)}
                          onContextMenu={event => {
                            event.preventDefault();
                            event.stopPropagation();
                            controller.setContextMenu({
                              mode: 'folder',
                              posX: event.clientX,
                              posY: event.clientY,
                              folderPath,
                            });
                          }}
                        />
                      </LayoutGridItem>
                    );
                  })}

                {controller.filteredDecks.map(deck => (
                  <LayoutGridItem key={deck.id} layoutKey={`pptx-deck:${deck.id}`}>
                    <PptxDeckRow
                      deck={deck}
                      isDeckSelected={controller.isSelected(deck.id)}
                      isRerendering={
                        controller.rerenderingDeckId === deck.id ||
                        renderProgress.activeDeckId === deck.id ||
                        renderProgress.queuedDeckIds.includes(deck.id)
                      }
                      selectedIds={controller.selectedIds}
                      filteredDecks={controller.filteredDecks}
                      isMarqueeActive={controller.isMarqueeActive}
                      onItemClick={controller.handleItemClick}
                      onSelectDeck={onSelectDeck}
                      onProjectDeck={onProjectDeck}
                      onOpenContextMenu={(posX, posY, isBatch) => {
                        controller.setContextMenu(
                          isBatch ? { mode: 'batch', posX, posY } : { mode: 'item', posX, posY, deck },
                        );
                      }}
                    />
                  </LayoutGridItem>
                ))}
              </LibraryGrid>
            )}
          </PresencePanel>
          <MarqueeSelectionBox rect={controller.marqueeRect} />
        </div>
      </ScrollArea>
      <PptxFilesContextMenu
        controller={controller}
        onAddToLiturgy={onAddToLiturgy}
        onPreviewDeck={deck => {
          previewDeck.value = deck;
        }}
      />
      <PptxPreviewModal
        deck={previewDeck.value}
        onClose={() => {
          previewDeck.value = null;
        }}
        onOpenWorkspace={deck => onSelectDeck?.(deck)}
      />
    </Surface>
  );
}
