/**
 * @module slices/media/ui/components/MediaGridOverlays
 * @description Overlays flutuantes (menu de contexto e modal lightbox de preview) da grade de mídias.
 */

import type { MediaItem } from '../../contracts/media-contracts';
import type { ActiveMediaContextMenu } from '../hooks/useMediaGridController';
import { MediaContextMenu } from './MediaContextMenu';
import { MediaPreviewModal } from './MediaPreviewModal';

/** Propriedades dos overlays flutuantes da grade de mídias. */
interface MediaGridOverlaysProps {
  activeMenu: ActiveMediaContextMenu | null;
  activePreview: MediaItem | null;
  currentFolder: string;
  folders: string[];
  selectedIds: Set<string>;
  onCloseMenu: () => void;
  onClosePreview: () => void;
  onOpenPreview: (item: MediaItem) => void;
  onCreateFolder: () => void;
  onOpenLocalFolder: (folderOverride?: string) => void;
  onImportFiles: () => void;
  onRescan: () => void;
  onMoveBatch: (targetFolder: string) => void;
  onDeleteBatch: () => void;
  onProjectMedia?: (item: MediaItem) => void;
  onApplyBackground: (item: MediaItem) => void;
  onCopyToScope?: (item: MediaItem, scope: 'WORSHIP_BG' | 'BIBLE_BG') => void;
  onRevealFile: (itemId: string) => void;
  onRenameMedia: (item: MediaItem) => void;
  onDeleteMedia: (itemId: string) => void;
  onRenameFolder: (path: string) => void;
  onDeleteFolder: (path: string) => void;
}

function buildItemCallbacks(menuItem: MediaItem | undefined, props: MediaGridOverlaysProps) {
  if (!menuItem) return {};
  return {
    itemLabel: menuItem.name,
    isAudioItem: menuItem.type === 'AUDIO',
    onProjectFullscreen: props.onProjectMedia ? () => props.onProjectMedia?.(menuItem) : undefined,
    onPrimaryAction: () => props.onApplyBackground(menuItem),
    onCopyToWorshipBg: props.onCopyToScope ? () => props.onCopyToScope?.(menuItem, 'WORSHIP_BG') : undefined,
    onCopyToBibleBg: props.onCopyToScope ? () => props.onCopyToScope?.(menuItem, 'BIBLE_BG') : undefined,
    onPreviewItem: () => props.onOpenPreview(menuItem),
    onRevealFile: () => props.onRevealFile(menuItem.id),
    onRenameItem: () => props.onRenameMedia(menuItem),
    onDeleteItem: () => props.onDeleteMedia(menuItem.id),
  };
}

/**
 * Renderiza o menu de contexto e o modal de preview ampliado da grade de mídias quando ativos.
 */
export function MediaGridOverlays(props: MediaGridOverlaysProps) {
  const { activeMenu, activePreview } = props;
  const itemCallbacks = buildItemCallbacks(activeMenu?.item, props);

  return (
    <>
      {activeMenu && (
        <MediaContextMenu
          mode={activeMenu.mode}
          posX={activeMenu.posX}
          posY={activeMenu.posY}
          currentFolder={props.currentFolder}
          availableFolders={props.folders}
          selectedCount={props.selectedIds.size}
          folderPath={activeMenu.folderPath}
          onClose={props.onCloseMenu}
          onCreateFolder={props.onCreateFolder}
          onOpenLocalFolder={props.onOpenLocalFolder}
          onImportFiles={props.onImportFiles}
          onRescan={props.onRescan}
          onMoveBatch={props.onMoveBatch}
          onDeleteBatch={props.onDeleteBatch}
          onRenameFolder={props.onRenameFolder}
          onDeleteFolder={props.onDeleteFolder}
          {...itemCallbacks}
        />
      )}

      {activePreview && (
        <MediaPreviewModal
          item={activePreview}
          onClose={props.onClosePreview}
          onApplyBackground={props.onApplyBackground}
        />
      )}
    </>
  );
}
