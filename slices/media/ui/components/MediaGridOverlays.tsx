/**
 * @module slices/media/ui/components/MediaGridOverlays
 * @description Overlays flutuantes (menu de contexto e modal lightbox de preview) da grade de mídias.
 */

import type { MediaItem } from '../../contracts/media-contracts';
import type { MediaGridOverlaysState, MediaGridOverlaysActions } from '../types/media-grid-types';
import { MediaContextMenu } from './MediaContextMenu';
import { MediaPreviewModal } from './MediaPreviewModal';

/** Propriedades dos overlays flutuantes da grade de mídias. */
interface MediaGridOverlaysProps {
  state: MediaGridOverlaysState;
  actions: MediaGridOverlaysActions;
}

function buildItemCallbacks(menuItem: MediaItem | undefined, actions: MediaGridOverlaysActions) {
  if (!menuItem) return {};
  return {
    itemLabel: menuItem.name,
    isAudioItem: menuItem.type === 'AUDIO',
    onProjectFullscreen: actions.onProjectMedia ? () => actions.onProjectMedia?.(menuItem) : undefined,
    onPrimaryAction: () => actions.onApplyBackground(menuItem),
    onCopyToWorshipBg: actions.onCopyToScope ? () => actions.onCopyToScope?.(menuItem, 'WORSHIP_BG') : undefined,
    onCopyToBibleBg: actions.onCopyToScope ? () => actions.onCopyToScope?.(menuItem, 'BIBLE_BG') : undefined,
    onPreviewItem: () => actions.onOpenPreview(menuItem),
    onRevealFile: () => actions.onRevealFile(menuItem.id),
    onRenameItem: () => actions.onRenameMedia(menuItem),
    onDeleteItem: () => actions.onDeleteMedia(menuItem.id),
  };
}

/**
 * Renderiza o menu de contexto e o modal de preview ampliado da grade de mídias quando ativos.
 */
export function MediaGridOverlays(props: MediaGridOverlaysProps) {
  const { state, actions } = props;
  const { activeMenu, activePreview } = state;
  const itemCallbacks = buildItemCallbacks(activeMenu?.item, actions);

  return (
    <>
      {activeMenu && (
        <MediaContextMenu
          target={{
            mode: activeMenu.mode,
            posX: activeMenu.posX,
            posY: activeMenu.posY,
            currentFolder: state.currentFolder,
            availableFolders: state.folders,
            selectedCount: state.selectedIds.size,
            folderPath: activeMenu.folderPath,
            itemLabel: itemCallbacks.itemLabel,
            isAudioItem: itemCallbacks.isAudioItem,
          }}
          actions={{
            onClose: actions.onCloseMenu,
            canvas: {
              onCreateFolder: actions.onCreateFolder,
              onOpenLocalFolder: actions.onOpenLocalFolder,
              onImportFiles: actions.onImportFiles,
              onRescan: actions.onRescan,
            },
            batch: {
              onMoveBatch: actions.onMoveBatch,
              onDeleteBatch: actions.onDeleteBatch,
            },
            folder: {
              onOpenLocalFolder: actions.onOpenLocalFolder,
              onRenameFolder: actions.onRenameFolder,
              onDeleteFolder: actions.onDeleteFolder,
            },
            item: {
              onClose: actions.onCloseMenu,
              onProjectFullscreen: itemCallbacks.onProjectFullscreen,
              onPrimaryAction: itemCallbacks.onPrimaryAction,
              onCopyToWorshipBg: itemCallbacks.onCopyToWorshipBg,
              onCopyToBibleBg: itemCallbacks.onCopyToBibleBg,
              onPreviewItem: itemCallbacks.onPreviewItem,
              onRevealFile: itemCallbacks.onRevealFile,
              onRenameItem: itemCallbacks.onRenameItem,
              onDeleteItem: itemCallbacks.onDeleteItem,
            },
          }}
        />
      )}

      {activePreview && (
        <MediaPreviewModal
          item={activePreview}
          onClose={actions.onClosePreview}
          onApplyBackground={actions.onApplyBackground}
        />
      )}
    </>
  );
}
