/**
 * @module slices/pptx/ui/components/PptxFilesPanel
 * @description Painel padronizado de Apresentações e PDFs com busca, pastas reais em disco, seleção em lote (Marquee), prévia em lightbox, menu de contexto rico e abertura no SO (FEAT-006..008).
 */

import { useSignal } from '@preact/signals-react';
import { PresencePanel, type PresenceDirection } from '@ui/components/ui/motion/presence-primitives';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { Surface } from '@ui/components/ui/surface';
import type { PptxPresentation } from '../../contracts/pptx-contracts';
import { MediaContextMenu } from '@slices/media/ui/components/MediaContextMenu';
import { isInternalCordisDrag } from '@slices/media/ui/components/media-grid-card-helpers';
import { usePptxFilesController } from '../hooks/usePptxFilesController';
import { PptxFilesToolbar } from './PptxFilesToolbar';
import { PptxFolderList } from './PptxFolderList';
import { PptxDeckRow } from './PptxDeckRow';
import { PptxFilesStatusView } from './PptxFilesStatusView';
import { PptxPreviewModal } from './PptxPreviewModal';
import { buildPptxMenuActions, type PptxPanelController } from './pptx-files-menu-helpers';

/** Propriedades do painel de arquivos PPTX e PDF. */
interface PptxFilesPanelProps {
  onSelectDeck?: (deck: PptxPresentation) => void;
  onAddToLiturgy?: (deck: PptxPresentation) => void;
  contentDirection?: PresenceDirection;
}

function renderPptxContextMenu(
  controller: PptxPanelController,
  onAddToLiturgy?: (deck: PptxPresentation) => void,
  onPreviewDeck?: (deck: PptxPresentation) => void,
) {
  const menu = controller.contextMenu;
  if (!menu) return null;
  const { mode, posX, posY, folderPath, deck } = menu;
  const target = {
    mode,
    posX,
    posY,
    currentFolder: controller.currentFolder,
    availableFolders: controller.folders,
    selectedCount: controller.selectedIds.size,
    folderPath,
    itemLabel: deck?.title,
  };
  return <MediaContextMenu target={target} actions={buildPptxMenuActions(controller, onAddToLiturgy, onPreviewDeck)} />;
}

/**
 * Painel de arquivos (.pptx / .pdf) padronizado com persistência real em `assets/media/files/`.
 */
export function PptxFilesPanel({ onSelectDeck, onAddToLiturgy, contentDirection = 'none' }: PptxFilesPanelProps) {
  const { fileInputRef, scrollContainerRef, ...controller } = usePptxFilesController();
  const previewDeck = useSignal<PptxPresentation | null>(null);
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
        }}
      />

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
        <div className="p-2.5">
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
              <div className="@container flex flex-col gap-2">
                {!controller.searchQuery && controller.immediateChildFolders.length > 0 && (
                  <PptxFolderList
                    folders={controller.immediateChildFolders}
                    allDecks={controller.allDecks}
                    dropTargetFolder={controller.dropTargetFolder}
                    onSelectFolder={controller.setCurrentFolder}
                    onDropTargetChange={controller.setDropTargetFolder}
                    onFolderDropMove={controller.handleFolderDropMove}
                    onOpenFolderMenu={(folderPath, posX, posY) => {
                      controller.setContextMenu({ mode: 'folder', posX, posY, folderPath });
                    }}
                  />
                )}

                {controller.filteredDecks.length > 0 && (
                  <div className="grid grid-cols-1 gap-2 @[280px]:grid-cols-2">
                    {controller.filteredDecks.map(deck => (
                      <PptxDeckRow
                        key={deck.id}
                        deck={deck}
                        isDeckSelected={controller.isSelected(deck.id)}
                        isRerendering={controller.rerenderingDeckId === deck.id}
                        selectedIds={controller.selectedIds}
                        filteredDecks={controller.filteredDecks}
                        isMarqueeActive={controller.isMarqueeActive}
                        onItemClick={controller.handleItemClick}
                        onSelectDeck={onSelectDeck}
                        onDeleteDeck={deckId => void controller.handleDeleteDeck(deckId)}
                        onRerenderDeck={deckId => void controller.handleRerenderDeck(deckId)}
                        onOpenContextMenu={(posX, posY, isBatch) => {
                          controller.setContextMenu(
                            isBatch ? { mode: 'batch', posX, posY } : { mode: 'item', posX, posY, deck },
                          );
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </PresencePanel>

          {controller.marqueeRect && (
            <Surface
              tone="accent"
              border="accent"
              radius="sm"
              data-testid="marquee-selection-box"
              style={controller.marqueeRect}
              className="pointer-events-none absolute z-40"
            />
          )}
        </div>
      </ScrollArea>

      {renderPptxContextMenu(controller, onAddToLiturgy, deck => {
        previewDeck.value = deck;
      })}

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
