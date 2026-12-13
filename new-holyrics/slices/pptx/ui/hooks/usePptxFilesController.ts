/**
 * @module slices/pptx/ui/hooks/usePptxFilesController
 * @description Hook controlador do painel de apresentações PPTX e PDF com pastas reais e seleção Marquee.
 */

import { useEffect, useRef, useCallback } from 'react';
import { useSignal, useComputed } from '@preact/signals-react';
import type { PptxPresentation } from '../../contracts/pptx-contracts';
import { pptxService } from '../services/pptx-service';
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

/**
 * Controla estado, catálogo, seleção múltipla e ações de arquivos PPTX/PDF.
 *
 * @returns Estado reativo, referências de DOM e manipuladores do painel.
 */
export function usePptxFilesController() {
  const decks = useSignal<PptxPresentation[]>([]);
  const folders = useSignal<string[]>([]);
  const currentFolder = useSignal<string>('');
  const searchQuery = useSignal('');
  const isUploading = useSignal(false);
  const contextMenu = useSignal<PptxContextMenuState | null>(null);
  const dropTargetFolder = useSignal<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const loadCatalog = useCallback(() => {
    Promise.all([pptxService.listAll(), pptxService.listFolders()])
      .then(([loadedDecks, loadedFolders]) => {
        decks.value = loadedDecks;
        folders.value = loadedFolders;
      })
      .catch(() => {
        decks.value = [];
        folders.value = [];
      });
  }, [decks, folders]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    const close = () => {
      contextMenu.value = null;
    };
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [contextMenu]);

  const immediateChildFolders = useComputed(() => computeImmediateChildFolders(folders.value, currentFolder.value));
  const filteredDecks = useComputed(() => filterPptxDecks(decks.value, currentFolder.value, searchQuery.value));
  const orderedDeckIds = useComputed(() => filteredDecks.value.map(deck => deck.id));

  const handleDeleteBatch = useCallback(
    async (ids: string[]) => {
      const firstId = ids[0];
      if (!firstId) return;
      if (ids.length > 1 && !window.confirm(`Excluir ${ids.length} apresentações selecionadas?`)) return;
      decks.value =
        ids.length === 1 ? await pptxService.deletePresentation(firstId) : await pptxService.deleteBatch(ids);
    },
    [decks],
  );

  const { selectedIds, marqueeRect, isMarqueeActive, clearSelection, isSelected, handleItemClick, handlePointerDown } =
    useMarqueeSelection({
      containerRef: scrollContainerRef,
      orderedIds: orderedDeckIds.value,
      onDeleteSelected: ids => {
        void handleDeleteBatch(ids).then(clearSelection);
      },
    });

  const folderValue = currentFolder.value;
  useEffect(() => {
    clearSelection();
  }, [folderValue, clearSelection]);

  const handleUploadFiles = async (files: FileList | File[]) => {
    isUploading.value = true;
    try {
      for (const file of Array.from(files)) {
        const created = await ingestSinglePptxFile(file, currentFolder.value);
        decks.value = [created, ...decks.value.filter(entry => entry.id !== created.id)];
      }
      folders.value = await pptxService.listFolders();
    } finally {
      isUploading.value = false;
    }
  };

  const handleCreateFolder = async () => {
    const name = window.prompt('Nome da nova pasta:');
    if (!name?.trim()) return;
    await pptxService.createFolder(currentFolder.value ? `${currentFolder.value}/${name.trim()}` : name.trim());
    loadCatalog();
  };

  const handleRenameDeck = async (deck: PptxPresentation) => {
    const nextTitle = window.prompt('Novo nome da apresentação:', deck.title);
    if (!nextTitle?.trim() || nextTitle.trim() === deck.title) return;
    await pptxService.renamePresentation(deck.id, nextTitle.trim());
    loadCatalog();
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
    loadCatalog();
  };

  const handleDeleteDeck = async (deckId: string) => {
    decks.value = await pptxService.deletePresentation(deckId);
    clearSelection();
  };

  const handleDeleteFolder = async (folderPath: string) => {
    if (!window.confirm(`Remover a pasta "${folderPath}" e todo o seu conteúdo?`)) return;
    await pptxService.deleteFolder(folderPath);
    if (currentFolder.value === folderPath || currentFolder.value.startsWith(`${folderPath}/`)) {
      currentFolder.value = '';
    }
    loadCatalog();
  };

  const handleMoveDecks = async (ids: string[], targetFolder: string) => {
    if (ids.length === 0) return;
    decks.value = await pptxService.moveItems(ids, targetFolder);
    clearSelection();
  };

  const handleRescan = async () => {
    const refreshed = await pptxService.rescan();
    decks.value = refreshed.decks;
    folders.value = refreshed.folders;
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
    folders: folders.value,
    currentFolder: currentFolder.value,
    setCurrentFolder: (folder: string) => {
      currentFolder.value = folder;
    },
    searchQuery: searchQuery.value,
    setSearchQuery: (query: string) => {
      searchQuery.value = query;
    },
    isUploading: isUploading.value,
    contextMenu: contextMenu.value,
    setContextMenu: (menu: PptxContextMenuState | null) => {
      contextMenu.value = menu;
    },
    dropTargetFolder: dropTargetFolder.value,
    setDropTargetFolder: (folder: string | null) => {
      dropTargetFolder.value = folder;
    },
    immediateChildFolders: immediateChildFolders.value,
    filteredDecks: filteredDecks.value,
    fileInputRef,
    scrollContainerRef,
    openFilePicker: () => fileInputRef.current?.click(),
    selectedIds,
    marqueeRect,
    isMarqueeActive,
    clearSelection,
    isSelected,
    handleItemClick,
    handlePointerDown,
    handleUploadFiles,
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
