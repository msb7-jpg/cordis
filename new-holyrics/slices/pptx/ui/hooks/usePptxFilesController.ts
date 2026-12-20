/**
 * @module slices/pptx/ui/hooks/usePptxFilesController
 * @description Hook controlador do painel de apresentações PPTX e PDF com TanStack Query v5, pastas reais e seleção Marquee.
 */

import { useEffect, useRef, useCallback } from 'react';
import { useSignal } from '@preact/signals-react';
import { useQueryClient } from '@tanstack/react-query';
import type { PptxPresentation } from '../../contracts/pptx-contracts';
import { pptxService } from '../services/pptx-service';
import { pptxQueryKeys, usePptxCatalogQuery } from '../queries/pptx-queries';
import { useMarqueeSelection } from '@slices/media/ui/hooks/useMarqueeSelection';
import type { MediaContextMenuMode } from '@slices/media/ui/types/media-context-menu-types';
import {
  computeImmediateChildFolders,
  filterPptxDecks,
  ingestSinglePptxFile,
  parsePptxMoveIds,
} from './pptx-files-helpers';

/** Estado do menu de contexto do painel de apresentações PPTX/PDF. */
interface PptxContextMenuState {
  mode: MediaContextMenuMode;
  posX: number;
  posY: number;
  deck?: PptxPresentation;
  folderPath?: string;
}

const EMPTY_DECKS: PptxPresentation[] = [];
const EMPTY_FOLDERS: string[] = [];

/**
 * Controla estado, catálogo, seleção múltipla e ações de arquivos PPTX/PDF.
 *
 * @returns Estado reativo, referências de DOM e manipuladores do painel.
 */
export function usePptxFilesController() {
  const queryClient = useQueryClient();
  const catalogQuery = usePptxCatalogQuery();
  const decks = catalogQuery.data?.decks ?? EMPTY_DECKS;
  const folders = catalogQuery.data?.folders ?? EMPTY_FOLDERS;

  const currentFolder = useSignal<string>('');
  const searchQuery = useSignal('');
  const isUploading = useSignal(false);
  const rerenderingDeckId = useSignal<string | null>(null);
  const contextMenu = useSignal<PptxContextMenuState | null>(null);
  const dropTargetFolder = useSignal<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const invalidateCatalog = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: pptxQueryKeys.all });
  }, [queryClient]);

  useEffect(() => {
    const close = () => {
      contextMenu.value = null;
    };
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [contextMenu]);

  const immediateChildFolders = computeImmediateChildFolders(folders, currentFolder.value);
  const filteredDecks = filterPptxDecks(decks, currentFolder.value, searchQuery.value);
  const orderedDeckIds = filteredDecks.map(deck => deck.id);

  const handleDeleteBatch = useCallback(
    async (ids: string[]) => {
      const firstId = ids[0];
      if (!firstId) return;
      if (ids.length > 1 && !window.confirm(`Excluir ${ids.length} apresentações selecionadas?`)) return;
      if (ids.length === 1) await pptxService.deletePresentation(firstId);
      else await pptxService.deleteBatch(ids);
      invalidateCatalog();
    },
    [invalidateCatalog],
  );

  const marquee = useMarqueeSelection({
    containerRef: scrollContainerRef,
    orderedIds: orderedDeckIds,
    onDeleteSelected: ids => {
      void handleDeleteBatch(ids).then(marquee.clearSelection);
    },
  });

  const { clearSelection } = marquee;
  const folderValue = currentFolder.value;
  useEffect(() => {
    clearSelection();
  }, [folderValue, clearSelection]);

  const handleUploadFiles = async (files: FileList | File[]) => {
    isUploading.value = true;
    try {
      for (const file of Array.from(files)) {
        await ingestSinglePptxFile(file, currentFolder.value);
      }
      invalidateCatalog();
    } finally {
      isUploading.value = false;
    }
  };

  const handleRerenderDeck = async (deckId: string) => {
    rerenderingDeckId.value = deckId;
    try {
      await pptxService.rerenderPresentation(deckId);
      invalidateCatalog();
    } finally {
      rerenderingDeckId.value = null;
    }
  };

  const handleCreateFolder = async () => {
    const name = window.prompt('Nome da nova pasta:');
    if (!name?.trim()) return;
    await pptxService.createFolder(currentFolder.value ? `${currentFolder.value}/${name.trim()}` : name.trim());
    invalidateCatalog();
  };

  const handleRenameDeck = async (deck: PptxPresentation) => {
    const nextTitle = window.prompt('Novo nome da apresentação:', deck.title);
    if (!nextTitle?.trim() || nextTitle.trim() === deck.title) return;
    await pptxService.renamePresentation(deck.id, nextTitle.trim());
    invalidateCatalog();
  };

  const handleRenameFolder = async (folderPath: string) => {
    const base = folderPath.split('/').pop() || folderPath;
    const nextName = window.prompt('Novo nome da pasta:', base);
    if (!nextName?.trim() || nextName.trim() === base) return;
    await pptxService.renameFolder(folderPath, nextName.trim());
    if (currentFolder.value === folderPath) {
      const parent = folderPath.includes('/') ? folderPath.slice(0, folderPath.lastIndexOf('/')) : '';
      currentFolder.value = parent ? `${parent}/${nextName.trim()}` : nextName.trim();
    }
    invalidateCatalog();
  };

  const handleDeleteDeck = async (deckId: string) => {
    await pptxService.deletePresentation(deckId);
    clearSelection();
    invalidateCatalog();
  };

  const handleDeleteFolder = async (folderPath: string) => {
    if (!window.confirm(`Remover a pasta "${folderPath}" e todo o seu conteúdo?`)) return;
    await pptxService.deleteFolder(folderPath);
    if (currentFolder.value === folderPath || currentFolder.value.startsWith(`${folderPath}/`)) {
      currentFolder.value = '';
    }
    invalidateCatalog();
  };

  const handleMoveDecks = async (ids: string[], targetFolder: string) => {
    if (ids.length === 0) return;
    await pptxService.moveItems(ids, targetFolder);
    clearSelection();
    invalidateCatalog();
  };

  const handleRescan = async () => {
    const refreshed = await pptxService.rescan();
    queryClient.setQueryData(pptxQueryKeys.catalog(), refreshed);
  };

  const handleFolderDropMove = (event: React.DragEvent, targetFolder: string) => {
    const ids = parsePptxMoveIds(event.dataTransfer.getData('application/lumen-move-ids'));
    if (ids) {
      event.preventDefault();
      event.stopPropagation();
      void handleMoveDecks(ids, targetFolder);
    }
    dropTargetFolder.value = null;
  };

  return {
    folders,
    currentFolder: currentFolder.value,
    setCurrentFolder: (folder: string) => {
      currentFolder.value = folder;
    },
    searchQuery: searchQuery.value,
    setSearchQuery: (query: string) => {
      searchQuery.value = query;
    },
    isLoading: catalogQuery.isPending,
    isError: catalogQuery.isError,
    retryLoad: () => void catalogQuery.refetch(),
    isUploading: isUploading.value,
    rerenderingDeckId: rerenderingDeckId.value,
    contextMenu: contextMenu.value,
    setContextMenu: (menu: PptxContextMenuState | null) => {
      contextMenu.value = menu;
    },
    dropTargetFolder: dropTargetFolder.value,
    setDropTargetFolder: (folder: string | null) => {
      dropTargetFolder.value = folder;
    },
    immediateChildFolders,
    filteredDecks,
    fileInputRef,
    scrollContainerRef,
    openFilePicker: () => fileInputRef.current?.click(),
    ...marquee,
    handleUploadFiles,
    handleRerenderDeck,
    handleCreateFolder,
    handleRenameDeck,
    handleRenameFolder,
    handleDeleteDeck,
    handleDeleteFolder,
    handleMoveDecks,
    handleDeleteBatch,
    handleRescan,
    handleOpenLocalFolder: (folderOverride?: string) =>
      pptxService.openLocalFolder(folderOverride ?? (currentFolder.value || undefined)),
    handleRevealFile: (deckId: string) => pptxService.revealFile(deckId),
    handleFolderDropMove,
  };
}
