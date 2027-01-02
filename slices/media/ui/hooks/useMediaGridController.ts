/**
 * @module slices/media/ui/hooks/useMediaGridController
 * @description Hook controlador do catálogo de mídias com TanStack Query v5, pastas isoladas, seleção Marquee e ações no disco.
 */

import { useEffect, useRef, useCallback } from 'react';
import { useSignal, useComputed } from '@preact/signals-react';
import { useQueryClient } from '@tanstack/react-query';
import type { BackgroundLayer } from '@cordis/core';
import type { MediaItem } from '../../contracts/media-contracts';
import { mediaQueryKeys, useMediaCatalogQuery } from '../queries/media-queries';
import { useMarqueeSelection } from '@ui/core/hooks/useMarqueeSelection';
import type { MediaContextMenuMode } from '../types/media-context-menu-types';
import {
  chunkMediaRows,
  computeMediaChildFolders,
  filterMediaCatalog,
  type MediaGridFilterType,
} from '../utils/media-grid-helpers';
import {
  createMediaGridActions,
  deleteMediaBatchWithConfirm,
  resolveActiveCategory,
} from '../utils/media-grid-actions';

/** Estado do menu de contexto ativo na grade de mídias. */
export interface ActiveMediaContextMenu {
  mode: MediaContextMenuMode;
  posX: number;
  posY: number;
  item?: MediaItem;
  folderPath?: string;
}

const EMPTY_MEDIA_LIST: MediaItem[] = [];
const EMPTY_FOLDERS: string[] = [];
const savedMediaViewByFilter: Partial<Record<MediaGridFilterType, { search: string; folder: string }>> = {};

function resolveEffectiveFilterType(filterType: MediaGridFilterType, localType: MediaGridFilterType) {
  return filterType === 'IMAGE' || filterType === 'VIDEO' || filterType === 'AUDIO' ? filterType : localType;
}

function useMediaContextMenuDismiss(contextMenu: { value: ActiveMediaContextMenu | null }) {
  useEffect(() => {
    const closeMenu = () => {
      contextMenu.value = null;
    };
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, [contextMenu]);
}

function useSyncPerFilterMediaState(
  filterType: MediaGridFilterType,
  selectedType: { value: MediaGridFilterType },
  currentFolder: { value: string },
  searchQuery: { value: string },
  scrollContainerRef: React.RefObject<HTMLDivElement | null>,
  effectiveSelectedType: MediaGridFilterType,
  clearSelection: () => void,
) {
  const prevFilterRef = useRef<MediaGridFilterType>(filterType);

  useEffect(() => {
    const previousFilter = prevFilterRef.current;
    if (previousFilter === filterType) return;

    savedMediaViewByFilter[previousFilter] = {
      search: searchQuery.value,
      folder: currentFolder.value,
    };
    const restored = savedMediaViewByFilter[filterType] ?? { search: '', folder: '' };
    selectedType.value = filterType;
    searchQuery.value = restored.search;
    currentFolder.value = restored.folder;
    prevFilterRef.current = filterType;
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [filterType, selectedType, currentFolder, searchQuery, scrollContainerRef]);

  const folderValue = currentFolder.value;
  const searchValue = searchQuery.value;
  useEffect(() => {
    savedMediaViewByFilter[filterType] = { search: searchValue, folder: folderValue };
  }, [filterType, searchValue, folderValue]);

  useEffect(() => {
    clearSelection();
  }, [filterType, effectiveSelectedType, folderValue, clearSelection]);
}

function getInitialMediaView(filterType: MediaGridFilterType): { search: string; folder: string } {
  return savedMediaViewByFilter[filterType] ?? { search: '', folder: '' };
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
  const queryClient = useQueryClient();
  const initialView = getInitialMediaView(filterType);
  const currentFolder = useSignal<string>(initialView.folder);
  const selectedType = useSignal<MediaGridFilterType>(filterType);
  const searchQuery = useSignal(initialView.search);
  const isUploading = useSignal(false);
  const previewItem = useSignal<MediaItem | null>(null);
  const contextMenu = useSignal<ActiveMediaContextMenu | null>(null);
  const dropTargetFolder = useSignal<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const effectiveSelectedType = resolveEffectiveFilterType(filterType, selectedType.value);
  const activeCategory = resolveActiveCategory(effectiveSelectedType);
  const catalogQuery = useMediaCatalogQuery(activeCategory);
  const mediaItems = catalogQuery.data?.items ?? EMPTY_MEDIA_LIST;
  const folderList = catalogQuery.data?.folders ?? EMPTY_FOLDERS;

  useMediaContextMenuDismiss(contextMenu);

  const invalidateCatalog = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: mediaQueryKeys.all });
  }, [queryClient]);

  const immediateChildFolders = computeMediaChildFolders(folderList, currentFolder.value);
  const filteredMedia = filterMediaCatalog(mediaItems, searchQuery.value, effectiveSelectedType, currentFolder.value);
  const filteredMediaSignal = useComputed(() => filteredMedia);

  const handleBatchDelete = useCallback(
    (ids: string[]) => deleteMediaBatchWithConfirm(ids, invalidateCatalog),
    [invalidateCatalog],
  );

  const marquee = useMarqueeSelection({
    containerRef: scrollContainerRef,
    orderedIds: filteredMedia.map(entry => entry.id),
    enableSelectAll: true,
    onDeleteSelected: ids => {
      void handleBatchDelete(ids).then(marquee.clearSelection);
    },
  });

  useSyncPerFilterMediaState(
    filterType,
    selectedType,
    currentFolder,
    searchQuery,
    scrollContainerRef,
    effectiveSelectedType,
    marquee.clearSelection,
  );

  const actions = {
    openFilePicker: () => fileInputRef.current?.click(),
    ...createMediaGridActions({
      activeCategory,
      currentFolder,
      isUploading,
      dropTargetFolder,
      filteredMedia: filteredMediaSignal,
      clearSelection: marquee.clearSelection,
      invalidateCatalog,
      setCatalogData: snapshot => {
        queryClient.setQueryData(mediaQueryKeys.catalog(activeCategory), snapshot);
      },
      handleBatchDelete,
      onSelectBackground,
    }),
  };

  return {
    allMedia: mediaItems,
    folders: folderList,
    currentFolder,
    selectedType,
    effectiveSelectedType,
    searchQuery,
    isLoading: catalogQuery.isPending,
    isError: catalogQuery.isError,
    retryLoad: () => void catalogQuery.refetch(),
    isUploading: isUploading.value,
    previewItem,
    contextMenu,
    dropTargetFolder,
    immediateChildFolders,
    filteredMedia,
    mediaRows: chunkMediaRows(filteredMedia),
    fileInputRef,
    scrollContainerRef,
    marquee,
    actions,
  };
}
