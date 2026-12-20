/**
 * @module slices/media/ui/components/MediaGridPanel
 * @description Catálogo visual virtualizado de mídias, áudio, pastas isoladas, seleção em lote (Marquee), preview e gerenciamento em disco (FEAT-005..008).
 */

import { useSyncExternalStore } from 'react';
import type { MediaItem, MediaType } from '../../contracts/media-contracts';
import type { BackgroundLayer } from '@lumen/core';
import { mediaPlaybackStore } from '../store/media-playback-store';
import { useMediaGridController } from '../hooks/useMediaGridController';
import { useFixedRowVirtualizer } from '../hooks/useFixedRowVirtualizer';
import { MediaGridToolbar } from './MediaGridToolbar';
import { MediaGridFolderList } from './MediaGridFolderList';
import { MediaVirtualizedRows } from './MediaVirtualizedRows';
import { MediaGridOverlays } from './MediaGridOverlays';
import { MediaGridStatusView } from './MediaGridStatusView';

/** Propriedades do painel em grade virtualizada de mídias. */
interface MediaGridPanelProps {
  activeBackground?: BackgroundLayer;
  onSelectBackground: (background: BackgroundLayer) => void;
  onProjectMedia?: (item: MediaItem) => void;
  filterType?: MediaType | 'ALL' | 'VISUAL';
  onDragMediaItem?: (event: React.DragEvent, item: MediaItem) => void;
  className?: string;
}

const VIRTUAL_ROW_ESTIMATE_PX = 104;

function resolveStatusMode(
  isLoading: boolean,
  isError: boolean,
  isEmpty: boolean,
): 'loading' | 'error' | 'empty' | null {
  if (isLoading) return 'loading';
  if (isError) return 'error';
  if (isEmpty) return 'empty';
  return null;
}

/**
 * Painel em grade virtualizada para seleção múltipla, pastas isoladas, preview e ações de SO em mídias reais.
 */
export function MediaGridPanel({
  activeBackground,
  onSelectBackground,
  onProjectMedia,
  filterType = 'VISUAL',
  onDragMediaItem,
  className = '',
}: MediaGridPanelProps) {
  const {
    folders,
    currentFolder,
    selectedType,
    effectiveSelectedType,
    searchQuery,
    isLoading,
    isError,
    retryLoad,
    isUploading,
    previewItem,
    contextMenu,
    dropTargetFolder,
    immediateChildFolders,
    filteredMedia,
    mediaRows,
    fileInputRef,
    scrollContainerRef,
    marquee,
    actions,
  } = useMediaGridController(filterType, onSelectBackground);

  const playbackSnapshot = useSyncExternalStore(mediaPlaybackStore.subscribe, mediaPlaybackStore.getSnapshot);
  const { totalSize, virtualItems } = useFixedRowVirtualizer(
    mediaRows.length,
    VIRTUAL_ROW_ESTIMATE_PX,
    6,
    scrollContainerRef,
  );
  const statusMode = resolveStatusMode(
    isLoading,
    isError,
    immediateChildFolders.length === 0 && filteredMedia.length === 0,
  );

  const handleDropFiles = (event: React.DragEvent) => {
    if (!event.dataTransfer.files?.length) return;
    event.preventDefault();
    void actions.uploadFiles(event.dataTransfer.files);
  };

  const handleCanvasContextMenu = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    contextMenu.value = {
      mode: marquee.selectedIds.size > 1 ? 'batch' : 'canvas',
      posX: event.clientX,
      posY: event.clientY,
    };
  };

  return (
    <div
      onDragOver={event => event.preventDefault()}
      onDrop={handleDropFiles}
      className={`flex flex-1 min-h-0 flex-col rounded-md bg-zinc-950 text-zinc-200 select-none overflow-hidden relative ${className}`}
    >
      <MediaGridToolbar
        filterType={filterType}
        selectedType={effectiveSelectedType}
        onSelectType={next => (selectedType.value = next)}
        searchQuery={searchQuery.value}
        onSearchChange={query => (searchQuery.value = query)}
        currentFolder={currentFolder.value}
        onSelectFolder={folder => (currentFolder.value = folder)}
        immediateChildFoldersCount={immediateChildFolders.length}
        selectedCount={marquee.selectedIds.size}
        isUploading={isUploading}
        dropTargetFolder={dropTargetFolder.value}
        onDropTargetChange={folder => (dropTargetFolder.value = folder)}
        onFolderDropMove={actions.handleFolderDropMove}
        fileInputRef={fileInputRef}
        onUploadFiles={files => void actions.uploadFiles(files)}
        onCreateFolder={() => void actions.handleCreateFolder()}
        onOpenLocalFolder={() => void actions.handleOpenLocalFolder()}
        onRescan={() => void actions.handleRescan()}
      />

      <div
        ref={scrollContainerRef}
        data-testid="media-grid-scroll-canvas"
        onPointerDown={marquee.handlePointerDown}
        onContextMenu={handleCanvasContextMenu}
        className="flex-1 min-h-0 overflow-y-auto p-2.5 relative"
      >
        {statusMode ? (
          <MediaGridStatusView
            mode={statusMode}
            selectedType={effectiveSelectedType}
            onRetry={retryLoad}
            onImportClick={actions.openFilePicker}
          />
        ) : (
          <div className="flex flex-col gap-2">
            {!searchQuery.value && immediateChildFolders.length > 0 && (
              <MediaGridFolderList
                folders={immediateChildFolders}
                dropTargetFolder={dropTargetFolder.value}
                onSelectFolder={folder => (currentFolder.value = folder)}
                onDropTargetChange={folder => (dropTargetFolder.value = folder)}
                onFolderDropMove={actions.handleFolderDropMove}
                onOpenFolderMenu={(folderPath, posX, posY) => {
                  contextMenu.value = { mode: 'folder', posX, posY, folderPath };
                }}
              />
            )}

            <MediaVirtualizedRows
              totalSize={totalSize}
              virtualItems={virtualItems}
              mediaRows={mediaRows}
              activeBackground={activeBackground}
              currentAudioTrackId={playbackSnapshot.currentTrack?.id ?? null}
              selectedIds={marquee.selectedIds}
              filteredMedia={filteredMedia}
              isMarqueeActive={marquee.isMarqueeActive}
              isSelected={marquee.isSelected}
              onItemClick={marquee.handleItemClick}
              onApplyBackground={actions.handleApplyBackground}
              onProjectMedia={onProjectMedia}
              onDragMediaItem={onDragMediaItem}
              onPreviewItem={item => (previewItem.value = item)}
              onDeleteMedia={itemId => void actions.handleDeleteMedia(itemId)}
              onOpenCardContextMenu={(item, posX, posY, isBatch) => {
                contextMenu.value = isBatch ? { mode: 'batch', posX, posY } : { mode: 'item', posX, posY, item };
              }}
            />
          </div>
        )}

        {marquee.marqueeRect && (
          <div
            data-testid="marquee-selection-box"
            style={marquee.marqueeRect}
            className="pointer-events-none absolute z-40 rounded-xs border border-sky-400 bg-sky-400/15"
          />
        )}
      </div>

      <MediaGridOverlays
        activeMenu={contextMenu.value}
        activePreview={previewItem.value}
        currentFolder={currentFolder.value}
        folders={folders}
        selectedIds={marquee.selectedIds}
        onCloseMenu={() => (contextMenu.value = null)}
        onClosePreview={() => (previewItem.value = null)}
        onOpenPreview={item => (previewItem.value = item)}
        onCreateFolder={() => void actions.handleCreateFolder()}
        onOpenLocalFolder={folderOverride => void actions.handleOpenLocalFolder(folderOverride)}
        onImportFiles={actions.openFilePicker}
        onRescan={() => void actions.handleRescan()}
        onMoveBatch={targetFolder => void actions.handleMoveItems(Array.from(marquee.selectedIds), targetFolder)}
        onDeleteBatch={() =>
          void actions.handleBatchDelete(Array.from(marquee.selectedIds)).then(marquee.clearSelection)
        }
        onProjectMedia={onProjectMedia}
        onApplyBackground={actions.handleApplyBackground}
        onRevealFile={itemId => void actions.handleRevealFile(itemId)}
        onRenameMedia={item => void actions.handleRenameMedia(item)}
        onDeleteMedia={itemId => void actions.handleDeleteMedia(itemId)}
        onRenameFolder={path => void actions.handleRenameFolder(path)}
        onDeleteFolder={path => void actions.handleDeleteFolder(path)}
      />
    </div>
  );
}
