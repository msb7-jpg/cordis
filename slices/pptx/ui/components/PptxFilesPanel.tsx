/**
 * @module slices/pptx/ui/components/PptxFilesPanel
 * @description Painel padronizado de Apresentações e PDFs com busca, pastas reais em disco, seleção em lote (Marquee), menu de contexto rico e abertura no SO (FEAT-006..008).
 */

import { Folder } from '@ui/components/ui/icons';
import { ListItem } from '@ui/components/ui/list-item';
import { Surface } from '@ui/components/ui/surface';
import type { PptxPresentation } from '../../contracts/pptx-contracts';
import { MediaContextMenu } from '@slices/media/ui/components/MediaContextMenu';
import { usePptxFilesController } from '../hooks/usePptxFilesController';
import { PptxFilesToolbar } from './PptxFilesToolbar';
import { PptxDeckRow } from './PptxDeckRow';
import { PptxFilesStatusView } from './PptxFilesStatusView';

/** Propriedades do painel de arquivos PPTX e PDF. */
interface PptxFilesPanelProps {
  onSelectDeck?: (deck: PptxPresentation) => void;
  onAddToLiturgy?: (deck: PptxPresentation) => void;
}

type PptxPanelController = Omit<ReturnType<typeof usePptxFilesController>, 'fileInputRef' | 'scrollContainerRef'>;

function buildPptxMenuActions(controller: PptxPanelController, onAddToLiturgy?: (deck: PptxPresentation) => void) {
  const targetDeck = controller.contextMenu?.deck;
  const onClose = () => controller.setContextMenu(null);
  const onOpenLocalFolder = (folderOverride?: string) => void controller.handleOpenLocalFolder(folderOverride);
  const selectedList = Array.from(controller.selectedIds);
  return {
    onClose,
    canvas: {
      onCreateFolder: () => void controller.handleCreateFolder(),
      onOpenLocalFolder,
      onImportFiles: controller.openFilePicker,
      onRescan: () => void controller.handleRescan(),
    },
    batch: {
      onMoveBatch: (folder: string) => void controller.handleMoveDecks(selectedList, folder),
      onDeleteBatch: () => void controller.handleDeleteBatch(selectedList).then(controller.clearSelection),
    },
    folder: {
      onOpenLocalFolder,
      onRenameFolder: (path: string) => void controller.handleRenameFolder(path),
      onDeleteFolder: (path: string) => void controller.handleDeleteFolder(path),
    },
    item: {
      onClose,
      onAddToLiturgy: targetDeck ? () => onAddToLiturgy?.(targetDeck) : undefined,
      onRevealFile: targetDeck ? () => void controller.handleRevealFile(targetDeck.id) : undefined,
      onRenameItem: targetDeck ? () => void controller.handleRenameDeck(targetDeck) : undefined,
      onDeleteItem: targetDeck ? () => void controller.handleDeleteDeck(targetDeck.id) : undefined,
    },
  };
}

function renderPptxContextMenu(controller: PptxPanelController, onAddToLiturgy?: (deck: PptxPresentation) => void) {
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
  return <MediaContextMenu target={target} actions={buildPptxMenuActions(controller, onAddToLiturgy)} />;
}

function renderPptxFolders(controller: PptxPanelController) {
  if (controller.searchQuery) return null;
  return controller.immediateChildFolders.map(folderPath => {
    const folderName = folderPath.split('/').pop() || folderPath;
    return (
      <ListItem
        key={folderPath}
        variant="bordered"
        size="sm"
        active={controller.dropTargetFolder === folderPath}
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
          controller.setContextMenu({ mode: 'folder', posX: event.clientX, posY: event.clientY, folderPath });
        }}
      >
        <Folder className="h-4 w-4 text-muted-foreground shrink-0" strokeWidth={1.75} />
        <span className="truncate text-xs font-medium text-foreground-secondary">{folderName}</span>
      </ListItem>
    );
  });
}

/**
 * Painel de arquivos (.pptx / .pdf) padronizado com persistência real em `assets/media/files/`.
 */
export function PptxFilesPanel({ onSelectDeck, onAddToLiturgy }: PptxFilesPanelProps) {
  const { fileInputRef, scrollContainerRef, ...controller } = usePptxFilesController();
  const isEmpty = controller.immediateChildFolders.length === 0 && controller.filteredDecks.length === 0;

  return (
    <Surface
      tone="canvas"
      radius="md"
      overflow="hidden"
      onDragOver={event => event.preventDefault()}
      onDrop={event => {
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
        }}
      />

      <div
        ref={scrollContainerRef}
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
        className="relative flex-1 min-h-0 overflow-y-auto p-2.5"
      >
        {controller.isLoading ? (
          <PptxFilesStatusView
            mode="loading"
            onRetry={controller.retryLoad}
            onImportClick={controller.openFilePicker}
          />
        ) : controller.isError ? (
          <PptxFilesStatusView mode="error" onRetry={controller.retryLoad} onImportClick={controller.openFilePicker} />
        ) : isEmpty ? (
          <PptxFilesStatusView mode="empty" onRetry={controller.retryLoad} onImportClick={controller.openFilePicker} />
        ) : (
          <div className="flex flex-col gap-1.5">
            {renderPptxFolders(controller)}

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
                onAddToLiturgy={onAddToLiturgy}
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

      {renderPptxContextMenu(controller, onAddToLiturgy)}
    </Surface>
  );
}
