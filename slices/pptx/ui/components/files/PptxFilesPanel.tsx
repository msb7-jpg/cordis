/**
 * @module slices/pptx/ui/components/PptxFilesPanel
 * @description Painel padronizado virtualizado de Apresentações e PDFs com busca, pastas reais em disco, seleção em lote (Marquee), prévia em lightbox, menu de contexto rico e abertura no SO (FEAT-006..008).
 */

import { useSignal } from '@preact/signals-react';
import { MarqueeSelectionBox } from '@ui/components/ui/marquee-selection-box';
import { PresencePanel, type PresenceDirection } from '@ui/components/ui/motion/presence-primitives';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { Surface } from '@ui/components/ui/surface';
import { isInternalCordisDrag } from '@ui/core/utils/drag-and-file-helpers';
import { useSyncExternalStore } from 'react';
import type { PptxPresentation } from '../../../contracts/pptx-contracts';
import { usePptxFilesController } from '../../hooks/usePptxFilesController';
import { pptxRenderProgressStore } from '../../store/pptx-render-progress-store';
import { PptxPreviewModal } from '../deck/PptxPreviewModal';
import { PptxFilesContextMenu } from './PptxFilesContextMenu';
import { PptxFilesStatusView } from './PptxFilesStatusView';
import { PptxFilesToolbar } from './PptxFilesToolbar';
import { PptxRenderProgressBar } from './PptxRenderProgressBar';
import { PptxVirtualizedRows } from './PptxVirtualizedRows';

/** Propriedades do painel de arquivos PPTX e PDF. */
interface PptxFilesPanelProps {
  onSelectDeck?: (deck: PptxPresentation) => void;
  onProjectDeck?: (deck: PptxPresentation) => void;
  onAddToLiturgy?: (deck: PptxPresentation) => void;
  contentDirection?: PresenceDirection;
}

/**
 * Painel de arquivos (.pptx / .pdf) padronizado e virtualizado com persistência real em `assets/media/files/`.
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
              <PptxVirtualizedRows
                scrollContainerRef={scrollContainerRef}
                allDecks={controller.allDecks}
                filteredDecks={controller.filteredDecks}
                folderHandlers={{
                  folders: controller.searchQuery ? [] : controller.immediateChildFolders,
                  dropTargetFolder: controller.dropTargetFolder,
                  onSelectFolder: controller.setCurrentFolder,
                  onDropTargetChange: controller.setDropTargetFolder,
                  onFolderDropMove: controller.handleFolderDropMove,
                }}
                deckHandlers={{
                  selectedIds: controller.selectedIds,
                  isMarqueeActive: controller.isMarqueeActive,
                  isSelected: controller.isSelected,
                  getDeckRenderInfo: deckId => {
                    const isActive = controller.rerenderingDeckId === deckId || renderProgress.activeDeckId === deckId;
                    if (isActive) {
                      return {
                        state: 'rendering',
                        slideProgress:
                          renderProgress.activeDeckId === deckId && renderProgress.totalSlides > 0
                            ? { current: renderProgress.currentSlide, total: renderProgress.totalSlides }
                            : undefined,
                      };
                    }
                    if (renderProgress.queuedDeckIds.includes(deckId)) {
                      return { state: 'queued' };
                    }
                    return { state: 'idle' };
                  },
                  onItemClick: controller.handleItemClick,
                  onSelectDeck,
                  onProjectDeck,
                }}
                onSetContextMenu={controller.setContextMenu}
              />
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
