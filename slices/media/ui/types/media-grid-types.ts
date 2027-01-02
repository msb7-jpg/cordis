/**
 * @module slices/media/ui/types/media-grid-types
 * @description Tipos agrupados de estado e ações para componentes da grade de mídias.
 */

import type { RefObject, DragEvent } from 'react';
import type { MediaItem } from '../../contracts/media-contracts';
import type { ActiveMediaContextMenu } from '../hooks/useMediaGridController';
import type { MediaGridFilterType } from '../utils/media-grid-helpers';

/** Estado agrupado dos overlays flutuantes da grade de mídias. */
export interface MediaGridOverlaysState {
  activeMenu: ActiveMediaContextMenu | null;
  activePreview: MediaItem | null;
  currentFolder: string;
  folders: string[];
  selectedIds: Set<string>;
}

/** Ações disparadas pelos overlays flutuantes da grade de mídias. */
export interface MediaGridOverlaysActions {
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

/** Estado agrupado da barra de ferramentas da grade de mídias. */
export interface MediaGridToolbarState {
  filterType?: MediaGridFilterType;
  selectedType: MediaGridFilterType;
  searchQuery: string;
  currentFolder: string;
  immediateChildFoldersCount: number;
  selectedCount: number;
  isUploading: boolean;
  dropTargetFolder: string | null;
  fileInputRef: RefObject<HTMLInputElement | null>;
}

/** Ações da barra de ferramentas da grade de mídias. */
export interface MediaGridToolbarActions {
  onSelectType: (nextType: MediaGridFilterType) => void;
  onSearchChange: (value: string) => void;
  onSelectFolder: (folder: string) => void;
  onDropTargetChange: (folder: string | null) => void;
  onFolderDropMove: (event: DragEvent, targetFolder: string) => void;
  onUploadFiles: (files: FileList) => void;
  onCreateFolder: () => void;
  onOpenLocalFolder: () => void;
  onRescan: () => void;
  onClearSelection: () => void;
}
