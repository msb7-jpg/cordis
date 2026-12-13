/**
 * @module slices/media/ui/hooks/useMediaGridController
 * @description Hook controlador do catálogo de mídias com pastas isoladas, seleção Marquee e ações no disco.
 */

import { useEffect, useRef, useCallback } from 'react';
import { useSignal, useComputed } from '@preact/signals-react';
import type { BackgroundLayer } from '@lumen/core';
import type { MediaItem, MediaType } from '../../contracts/media-contracts';
import { mediaService } from '../services/media-service';
import { useMarqueeSelection } from './useMarqueeSelection';
import type { MediaContextMenuMode } from '../types/media-context-menu-types';
import {
  chunkMediaRows,
  computeMediaChildFolders,
  filterMediaCatalog,
  type MediaGridFilterType,
} from './media-grid-helpers';
import { createMediaGridActions, deleteMediaBatchWithConfirm, resolveActiveCategory } from './media-grid-actions';

/** Estado do menu de contexto ativo na grade de mídias. */
export interface ActiveMediaContextMenu {
  mode: MediaContextMenuMode;
  posX: number;
  posY: number;
  item?: MediaItem;
  folderPath?: string;
}

function useMediaCatalogSync(
  filterType: MediaGridFilterType,
  activeCategory: MediaType | undefined,
  signals: {
    selectedType: { value: MediaGridFilterType };
    currentFolder: { value: string };
    mediaList: { value: MediaItem[] };
    folders: { value: string[] };
    contextMenu: { value: ActiveMediaContextMenu | null };
  },
) {
  const { selectedType, currentFolder, mediaList, folders, contextMenu } = signals;

  const loadMediaCatalog = useCallback(() => {
    Promise.all([mediaService.listMedia(activeCategory), mediaService.listFolders(activeCategory)])
      .then(([items, loadedFolders]) => {
        mediaList.value = items;
        folders.value = loadedFolders;
      })
      .catch(() => {
        mediaList.value = [];
        folders.value = [];
      });
  }, [activeCategory, mediaList, folders]);

  useEffect(() => {
    selectedType.value = filterType;
    currentFolder.value = '';
  }, [filterType, selectedType, currentFolder]);

  useEffect(() => {
    loadMediaCatalog();
  }, [loadMediaCatalog]);

  useEffect(() => {
    const closeMenu = () => {
      contextMenu.value = null;
    };
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, [contextMenu]);

  return loadMediaCatalog;
}

/**
 * Gerencia catálogo, filtros, pastas isoladas, seleção múltipla e mutações da grade de mídias.
 *
 * @param filterType - Filtro inicial da aba de mídia.
 * @param onSelectBackground - Callback para aplicar imagem ou vídeo como fundo.
 * @returns Estado reativo, refs de DOM e manipuladores da grade.
 */
export function useMediaGridController(
  filterType: MediaGridFilterType,
  onSelectBackground: (background: BackgroundLayer) => void,
) {
  const mediaList = useSignal<MediaItem[]>([]);
  const folders = useSignal<string[]>([]);
  const currentFolder = useSignal<string>('');
  const selectedType = useSignal<MediaGridFilterType>(filterType);
  const searchQuery = useSignal('');
  const isUploading = useSignal(false);
  const previewItem = useSignal<MediaItem | null>(null);
  const contextMenu = useSignal<ActiveMediaContextMenu | null>(null);
  const dropTargetFolder = useSignal<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const selectedTypeValue = selectedType.value;
  const activeCategory = resolveActiveCategory(selectedTypeValue);

  const loadMediaCatalog = useMediaCatalogSync(filterType, activeCategory, {
    selectedType,
    currentFolder,
    mediaList,
    folders,
    contextMenu,
  });

  const immediateChildFolders = useComputed(() => computeMediaChildFolders(folders.value, currentFolder.value));
  const filteredMedia = useComputed(() =>
    filterMediaCatalog(mediaList.value, searchQuery.value, selectedType.value, currentFolder.value),
  );
  const orderedMediaIds = useComputed(() => filteredMedia.value.map(entry => entry.id));
  const mediaRows = useComputed(() => chunkMediaRows(filteredMedia.value));

  const handleBatchDelete = useCallback(
    (ids: string[]) => deleteMediaBatchWithConfirm(ids, loadMediaCatalog),
    [loadMediaCatalog],
  );

  const marquee = useMarqueeSelection({
    containerRef: scrollContainerRef,
    orderedIds: orderedMediaIds.value,
    onDeleteSelected: ids => {
      void handleBatchDelete(ids).then(marquee.clearSelection);
    },
  });

  const { clearSelection } = marquee;
  const folderValue = currentFolder.value;
  useEffect(() => {
    clearSelection();
  }, [filterType, selectedTypeValue, folderValue, clearSelection]);

  const actions = {
    openFilePicker: () => fileInputRef.current?.click(),
    ...createMediaGridActions({
      activeCategory,
      currentFolder,
      mediaList,
      folders,
      isUploading,
      dropTargetFolder,
      filteredMedia,
      clearSelection,
      loadMediaCatalog,
      handleBatchDelete,
      onSelectBackground,
    }),
  };

  return {
    folders: folders.value,
    currentFolder,
    selectedType,
    searchQuery,
    isUploading: isUploading.value,
    previewItem,
    contextMenu,
    dropTargetFolder,
    immediateChildFolders: immediateChildFolders.value,
    filteredMedia: filteredMedia.value,
    mediaRows: mediaRows.value,
    fileInputRef,
    scrollContainerRef,
    marquee,
    actions,
  };
}
