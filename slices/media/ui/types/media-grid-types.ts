/**
 * @module slices/media/ui/types/media-grid-types
 * @description Tipos agrupados de estado e ações para componentes da grade de mídias.
 */

import type { RefObject, DragEvent, MouseEvent } from 'react';
import type { BackgroundLayer } from '@cordis/core';
import type { MediaItem } from '../../contracts/media-contracts';
import type { ActiveMediaContextMenu } from '../hooks/useMediaGridController';
import type { MediaGridFilterType } from '../hooks/media-grid-helpers';
import type { VirtualRowItem } from '../hooks/useFixedRowVirtualizer';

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
}

/** Estado de um card individual na grade de mídias. */
export interface MediaGridCardState {
  item: MediaItem;
  isCurrentlyActive: boolean;
  isCardSelected: boolean;
  selectedIds: Set<string>;
  filteredMedia: MediaItem[];
  isMarqueeActive: boolean;
}

/** Ações disponíveis para um card individual de mídia. */
export interface MediaGridCardActions {
  onItemClick: (id: string, event: MouseEvent) => { handledAsMultiSelect: boolean };
  onApplyBackground: (item: MediaItem) => void;
  onProjectMedia?: (item: MediaItem) => void;
  onDragMediaItem?: (event: DragEvent, item: MediaItem) => void;
  onPreviewItem: (item: MediaItem) => void;
  onDeleteMedia: (itemId: string) => void;
  onOpenContextMenu: (posX: number, posY: number, isBatch: boolean) => void;
}

/** Estado das linhas virtualizadas na grade de mídias. */
export interface MediaVirtualizedRowsState {
  totalSize: number;
  virtualItems: VirtualRowItem[];
  mediaRows: MediaItem[][];
  activeBackground?: BackgroundLayer;
  currentAudioTrackId: string | null;
  selectedIds: Set<string>;
  filteredMedia: MediaItem[];
  isMarqueeActive: boolean;
  isSelected: (itemId: string) => boolean;
}

/** Ações executadas sobre itens das linhas virtualizadas. */
export interface MediaVirtualizedRowsActions {
  onItemClick: (itemId: string, event: MouseEvent) => { handledAsMultiSelect: boolean };
  onApplyBackground: (item: MediaItem) => void;
  onProjectMedia?: (item: MediaItem) => void;
  onDragMediaItem?: (event: DragEvent, item: MediaItem) => void;
  onPreviewItem: (item: MediaItem) => void;
  onDeleteMedia: (itemId: string) => void;
  onOpenCardContextMenu: (item: MediaItem, posX: number, posY: number, isBatch: boolean) => void;
}
