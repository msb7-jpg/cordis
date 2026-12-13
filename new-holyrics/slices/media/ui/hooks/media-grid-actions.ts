/**
 * @module slices/media/ui/hooks/media-grid-actions
 * @description Ações interativas de CRUD de pastas e mídias (prompts, confirmação e chamadas HTTP).
 */

import type { BackgroundLayer } from '@lumen/core';
import type { MediaItem, MediaType } from '../../contracts/media-contracts';
import { mediaPlaybackStore } from '../store/media-playback-store';
import { mediaService } from '../services/media-service';
import { parseMediaMoveIds, type MediaGridFilterType } from './media-grid-helpers';

async function promptCreateMediaFolder(currentFolder: string, activeCategory?: MediaType): Promise<boolean> {
  const name = window.prompt('Nome da nova pasta:');
  if (!name?.trim()) return false;
  const nextPath = currentFolder ? `${currentFolder}/${name.trim()}` : name.trim();
  await mediaService.createFolder(nextPath, activeCategory ?? 'IMAGE');
  return true;
}

async function promptRenameMediaItem(item: MediaItem): Promise<boolean> {
  const nextName = window.prompt('Novo nome do arquivo:', item.name);
  if (!nextName?.trim() || nextName.trim() === item.name) return false;
  await mediaService.renameItem(item.id, nextName.trim());
  return true;
}

async function promptRenameMediaFolder(folderPath: string, activeCategory?: MediaType): Promise<boolean> {
  const base = folderPath.split('/').pop() || folderPath;
  const nextName = window.prompt('Novo nome da pasta:', base);
  if (!nextName?.trim() || nextName.trim() === base) return false;
  await mediaService.renameFolder(folderPath, nextName.trim(), activeCategory ?? 'IMAGE');
  return true;
}

async function confirmDeleteMediaFolder(folderPath: string, activeCategory?: MediaType): Promise<boolean> {
  if (!window.confirm(`Excluir a pasta "${folderPath}" e todo o seu conteúdo?`)) return false;
  await mediaService.deleteFolder(folderPath, activeCategory ?? 'IMAGE');
  return true;
}

/**
 * Resolve a categoria de mídia isolada a partir do filtro ativo da grade.
 *
 * @param selectedType - Filtro de visualização ativo.
 * @returns Categoria de mídia isolada ou undefined.
 */
export function resolveActiveCategory(selectedType: MediaGridFilterType): MediaType | undefined {
  if (selectedType === 'IMAGE' || selectedType === 'VIDEO' || selectedType === 'AUDIO') {
    return selectedType;
  }
  return undefined;
}

function applyMediaBackground(
  item: MediaItem,
  filteredItems: MediaItem[],
  onSelectBackground: (background: BackgroundLayer) => void,
) {
  if (item.type === 'AUDIO') {
    mediaPlaybackStore.loadAndPlayAudio(
      item,
      filteredItems.filter(entry => entry.type === 'AUDIO'),
    );
    return;
  }
  const isVideo = item.type === 'VIDEO';
  onSelectBackground({
    type: isVideo ? 'video' : 'image',
    source: `/api/media/stream/${encodeURIComponent(item.id)}`,
    loop: isVideo,
    muted: true,
  });
}

/**
 * Exclui um ou mais itens de mídia solicitando confirmação em exclusões em lote.
 *
 * @param ids - IDs dos itens a excluir.
 * @param onReload - Callback para recarregar o catálogo após exclusão.
 */
export async function deleteMediaBatchWithConfirm(ids: string[], onReload: () => void) {
  const firstId = ids[0];
  if (!firstId) return;
  if (ids.length > 1 && !window.confirm(`Excluir ${ids.length} itens selecionados?`)) return;
  if (ids.length === 1) await mediaService.deleteItem(firstId);
  else await mediaService.deleteBatch(ids);
  onReload();
}

interface MediaGridActionDeps {
  activeCategory: MediaType | undefined;
  currentFolder: { value: string };
  mediaList: { value: MediaItem[] };
  folders: { value: string[] };
  isUploading: { value: boolean };
  dropTargetFolder: { value: string | null };
  filteredMedia: { value: MediaItem[] };
  clearSelection: () => void;
  loadMediaCatalog: () => void;
  handleBatchDelete: (ids: string[]) => Promise<void>;
  onSelectBackground: (background: BackgroundLayer) => void;
}

/**
 * Constrói o conjunto de ações mutáveis do controlador da grade de mídias.
 *
 * @param deps - Dependências e sinais do controlador da grade.
 * @returns Objeto com manipuladores de mutação da grade.
 */
export function createMediaGridActions(deps: MediaGridActionDeps) {
  const handleMoveItems = async (ids: string[], targetFolder: string) => {
    if (ids.length === 0) return;
    await mediaService.moveItems(ids, targetFolder);
    deps.clearSelection();
    deps.loadMediaCatalog();
  };

  return {
    handleApplyBackground: (item: MediaItem) =>
      applyMediaBackground(item, deps.filteredMedia.value, deps.onSelectBackground),
    uploadFiles: async (files: FileList | File[]) => {
      deps.isUploading.value = true;
      try {
        for (const file of Array.from(files)) {
          await mediaService.uploadFile(file, deps.currentFolder.value, deps.activeCategory);
        }
        deps.loadMediaCatalog();
      } finally {
        deps.isUploading.value = false;
      }
    },
    handleDeleteMedia: async (itemId: string) => {
      await mediaService.deleteItem(itemId);
      deps.clearSelection();
      deps.loadMediaCatalog();
    },
    handleBatchDelete: deps.handleBatchDelete,
    handleCreateFolder: async () => {
      if (await promptCreateMediaFolder(deps.currentFolder.value, deps.activeCategory)) deps.loadMediaCatalog();
    },
    handleRenameMedia: async (item: MediaItem) => {
      if (await promptRenameMediaItem(item)) deps.loadMediaCatalog();
    },
    handleRenameFolder: async (folderPath: string) => {
      if (await promptRenameMediaFolder(folderPath, deps.activeCategory)) deps.loadMediaCatalog();
    },
    handleDeleteFolder: async (folderPath: string) => {
      if (!(await confirmDeleteMediaFolder(folderPath, deps.activeCategory))) return;
      if (deps.currentFolder.value === folderPath || deps.currentFolder.value.startsWith(`${folderPath}/`)) {
        deps.currentFolder.value = '';
      }
      deps.loadMediaCatalog();
    },
    handleMoveItems,
    handleRescan: async () => {
      const refreshed = await mediaService.rescan(deps.activeCategory);
      deps.mediaList.value = refreshed.items;
      deps.folders.value = refreshed.folders;
    },
    handleOpenLocalFolder: (folderOverride?: string) =>
      mediaService.openLocalFolder(folderOverride ?? deps.currentFolder.value, deps.activeCategory),
    handleRevealFile: (itemId: string) => mediaService.revealFile(itemId),
    handleFolderDropMove: (event: React.DragEvent, targetFolder: string) => {
      const ids = parseMediaMoveIds(event.dataTransfer.getData('application/lumen-move-ids'));
      if (ids) {
        event.preventDefault();
        event.stopPropagation();
        void handleMoveItems(ids, targetFolder);
      }
      deps.dropTargetFolder.value = null;
    },
  };
}
