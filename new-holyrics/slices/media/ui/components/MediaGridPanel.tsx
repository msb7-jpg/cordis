/**
 * @module slices/media/ui/components/MediaGridPanel
 * @description Catálogo visual virtualizado de mídias, áudio, pastas isoladas, seleção em lote (Marquee), preview e gerenciamento em disco (FEAT-005..008).
 */

import { useSyncExternalStore } from 'react';
import { Upload } from 'lucide-react';
import { RECOMMENDED_VIDEO_FORMAT_HINT, type MediaItem, type MediaType } from '../../contracts/media-contracts';
import type { BackgroundLayer } from '@lumen/core';
import { mediaPlaybackStore } from '../store/media-playback-store';
import { useMediaGridController } from '../hooks/useMediaGridController';
import { useFixedRowVirtualizer } from '../hooks/useFixedRowVirtualizer';
import { MediaGridToolbar } from './MediaGridToolbar';
import { MediaGridFolderList } from './MediaGridFolderList';
import { MediaVirtualizedRows } from './MediaVirtualizedRows';
import { MediaGridOverlays } from './MediaGridOverlays';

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
    searchQuery,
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
  const setFolder = (folder: string) => {
    currentFolder.value = folder;
  };
  const setDropTarget = (folder: string | null) => {
    dropTargetFolder.value = folder;
  };
  const closeMenu = () => {
    contextMenu.value = null;
  };
  const setPreview = (item: MediaItem | null) => {
    previewItem.value = item;
  };

  return (
    <div
      onDragOver={event => event.preventDefault()}
      onDrop={event => {
        if (event.dataTransfer.files?.length) {
          event.preventDefault();
          void actions.uploadFiles(event.dataTransfer.files);
        }
      }}
      className={`flex flex-1 min-h-0 flex-col rounded-md bg-zinc-950 text-zinc-200 select-none overflow-hidden relative ${className}`}
    >
      <MediaGridToolbar
        filterType={filterType}
        selectedType={selectedType.value}
        onSelectType={next => {
          selectedType.value = next;
        }}
        searchQuery={searchQuery.value}
        onSearchChange={query => {
          searchQuery.value = query;
        }}
        currentFolder={currentFolder.value}
        onSelectFolder={setFolder}
        immediateChildFoldersCount={immediateChildFolders.length}
        selectedCount={marquee.selectedIds.size}
        isUploading={isUploading}
        dropTargetFolder={dropTargetFolder.value}
        onDropTargetChange={setDropTarget}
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
        onContextMenu={event => {
          event.preventDefault();
          event.stopPropagation();
          contextMenu.value = {
            mode: marquee.selectedIds.size > 1 ? 'batch' : 'canvas',
            posX: event.clientX,
            posY: event.clientY,
          };
        }}
        className="flex-1 min-h-0 overflow-y-auto p-2.5 relative"
      >
        {immediateChildFolders.length === 0 && filteredMedia.length === 0 ? (
          <div
            data-no-marquee="true"
            onClick={actions.openFilePicker}
            className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-800 py-8 px-3 text-center cursor-pointer hover:border-zinc-700 transition"
          >
            <Upload className="h-6 w-6 text-zinc-500 mb-1.5" />
            <p className="text-xs font-medium text-zinc-300">Nenhuma mídia nesta pasta</p>
            <p className="text-[10px] text-zinc-500 mt-0.5">Arraste arquivos aqui ou clique para importar</p>
            {selectedType.value === 'VIDEO' && (
              <p className="text-[10px] text-zinc-500/80 mt-2 max-w-[260px]">{RECOMMENDED_VIDEO_FORMAT_HINT}</p>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {!searchQuery.value && immediateChildFolders.length > 0 && (
              <MediaGridFolderList
                folders={immediateChildFolders}
                dropTargetFolder={dropTargetFolder.value}
                onSelectFolder={setFolder}
                onDropTargetChange={setDropTarget}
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
              onPreviewItem={setPreview}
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
        onCloseMenu={closeMenu}
        onClosePreview={() => setPreview(null)}
        onOpenPreview={setPreview}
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
