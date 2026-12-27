/**
 * @module slices/media/ui/components/MediaGridPanel
 * @description Catálogo visual virtualizado de mídias, áudio, pastas isoladas, seleção em lote (Marquee), preview e gerenciamento em disco (FEAT-005..008).
 */

import { useSyncExternalStore } from 'react';
import type { MediaItem, MediaType } from '../../contracts/media-contracts';
import type { BackgroundLayer } from '@cordis/core';
import { PresencePanel, type PresenceDirection } from '@ui/components/ui/motion/presence-primitives';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { Surface } from '@ui/components/ui/surface';
import { mediaPlaybackStore } from '../store/media-playback-store';
import { useMediaGridController } from '../hooks/useMediaGridController';
import { useFixedRowVirtualizer } from '../hooks/useFixedRowVirtualizer';
import { MediaGridToolbar } from './MediaGridToolbar';
import { MediaGridFolderList } from './MediaGridFolderList';
import { MediaVirtualizedRows } from './MediaVirtualizedRows';
import { MediaGridOverlays } from './MediaGridOverlays';
import { MediaGridStatusView } from './MediaGridStatusView';
import {
  MediaGridProvider,
  type MediaGridCardActionHandlers,
  type MediaGridContextValue,
} from '../context/MediaGridContext';
import { isInternalCordisDrag } from './media-grid-card-helpers';
import {
  resolveStatusMode,
  createGridOverlayActions,
  createGridToolbarActions,
  createGridToolbarState,
} from './media-grid-panel-helpers';

/** Propriedades do painel em grade virtualizada de mídias. */
interface MediaGridPanelProps {
  activeBackground?: BackgroundLayer;
  onSelectBackground: (background: BackgroundLayer) => void;
  onProjectMedia?: (item: MediaItem) => void;
  filterType?: MediaType | 'ALL' | 'VISUAL';
  onDragMediaItem?: (event: React.DragEvent, item: MediaItem) => void;
  contentDirection?: PresenceDirection;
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
  contentDirection = 'none',
  className = '',
}: MediaGridPanelProps) {
  const controller = useMediaGridController(filterType, onSelectBackground);
  const {
    allMedia,
    folders,
    currentFolder,
    effectiveSelectedType,
    searchQuery,
    isLoading,
    isError,
    retryLoad,
    previewItem,
    contextMenu,
    dropTargetFolder,
    immediateChildFolders,
    filteredMedia,
    mediaRows,
    scrollContainerRef,
    marquee,
    actions,
  } = controller;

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
  const toolbarState = createGridToolbarState(controller, filterType);
  const toolbarActions = createGridToolbarActions(controller);
  const overlayActions = createGridOverlayActions(controller, onProjectMedia);
  const currentAudioTrackId = playbackSnapshot.currentTrack?.id ?? null;

  const cardActions: MediaGridCardActionHandlers = {
    onItemClick: marquee.handleItemClick,
    onApplyBackground: actions.handleApplyBackground,
    onProjectMedia,
    onDragMediaItem,
    onOpenCardContextMenu: (item, posX, posY, isBatch) => {
      contextMenu.value = isBatch ? { mode: 'batch', posX, posY } : { mode: 'item', posX, posY, item };
    },
  };

  return (
    <Surface
      tone="canvas"
      radius="md"
      overflow="hidden"
      onDragOver={event => event.preventDefault()}
      onDrop={event => {
        if (isInternalCordisDrag(event.dataTransfer)) return;
        if (!event.dataTransfer.files?.length) return;
        event.preventDefault();
        void actions.uploadFiles(event.dataTransfer.files);
      }}
      className={`relative flex flex-1 min-h-0 flex-col select-none ${className}`}
    >
      <MediaGridToolbar state={toolbarState} actions={toolbarActions} />

      <ScrollArea
        viewportRef={scrollContainerRef}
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
        className="relative flex-1 min-h-0"
      >
        <div className="p-2.5">
          <PresencePanel
            contentKey={effectiveSelectedType}
            direction={contentDirection}
            distance={12}
            speed="fast"
            mode="enter-only"
            className="flex min-h-full flex-col"
          >
            {statusMode ? (
              <MediaGridStatusView
                mode={statusMode}
                selectedType={effectiveSelectedType}
                onRetry={retryLoad}
                onImportClick={actions.openFilePicker}
              />
            ) : (
              <MediaGridProvider
                value={
                  {
                    selection: {
                      selectedIds: marquee.selectedIds,
                      isMarqueeActive: marquee.isMarqueeActive,
                      isSelected: marquee.isSelected,
                    },
                    filteredMedia,
                    cardActions,
                    activeBackground,
                    currentAudioTrackId,
                  } satisfies MediaGridContextValue
                }
              >
                <div className="@container flex flex-col gap-2">
                  {!searchQuery.value && immediateChildFolders.length > 0 && (
                    <MediaGridFolderList
                      folders={immediateChildFolders}
                      allMedia={allMedia}
                      selectedType={effectiveSelectedType}
                      dropTargetFolder={dropTargetFolder.value}
                      onSelectFolder={folder => (currentFolder.value = folder)}
                      onDropTargetChange={folder => (dropTargetFolder.value = folder)}
                      onFolderDropMove={actions.handleFolderDropMove}
                      onOpenFolderMenu={(folderPath, posX, posY) => {
                        contextMenu.value = { mode: 'folder', posX, posY, folderPath };
                      }}
                    />
                  )}

                  <MediaVirtualizedRows totalSize={totalSize} virtualItems={virtualItems} mediaRows={mediaRows} />
                </div>
              </MediaGridProvider>
            )}
          </PresencePanel>

          {marquee.marqueeRect && (
            <Surface
              tone="accent"
              border="accent"
              radius="sm"
              data-testid="marquee-selection-box"
              style={marquee.marqueeRect}
              className="pointer-events-none absolute z-40"
            />
          )}
        </div>
      </ScrollArea>

      <MediaGridOverlays
        state={{
          activeMenu: contextMenu.value,
          activePreview: previewItem.value,
          currentFolder: currentFolder.value,
          folders,
          selectedIds: marquee.selectedIds,
        }}
        actions={overlayActions}
      />
    </Surface>
  );
}
