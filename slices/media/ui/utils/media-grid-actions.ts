/**
 * @module slices/media/ui/hooks/media-grid-actions
 * @description Ações interativas de CRUD de pastas e mídias (prompts, confirmação e chamadas HTTP).
 */

import type { BackgroundLayer } from '@cordis/core';
import { displayService } from '@slices/navigation/ui/services/display-service';
import { toast } from '@ui/components/ui/sonner';
import { confirmDialog, promptDialog } from '@ui/core/dialog/dialog-store';
import type { BackgroundMediaScope, MediaItem, MediaType } from '../../contracts/media-contracts';
import { mediaPlaybackStore } from '../store/media-playback-store';
import { mediaService } from '../services/media-service';
import { parseMediaMoveIds, type MediaGridFilterType } from './media-grid-helpers';

async function promptCreateMediaFolder(currentFolder: string, activeCategory?: MediaType): Promise<boolean> {
  const name = await promptDialog({
    title: 'Nova Pasta',
    label: 'Nome da nova pasta',
    placeholder: 'Ex: Fundos de Culto',
    confirmLabel: 'Criar Pasta',
  });
  if (!name?.trim()) return false;
  const nextPath = currentFolder ? `${currentFolder}/${name.trim()}` : name.trim();
  await mediaService.createFolder(nextPath, activeCategory ?? 'IMAGE');
  return true;
}

async function promptRenameMediaItem(item: MediaItem): Promise<boolean> {
  const nextName = await promptDialog({
    title: 'Renomear Arquivo',
    label: 'Novo nome do arquivo',
    defaultValue: item.name,
    confirmLabel: 'Renomear',
  });
  if (!nextName?.trim() || nextName.trim() === item.name) return false;
  await mediaService.renameItem(item.id, nextName.trim());
  return true;
}

async function promptRenameMediaFolder(folderPath: string, activeCategory?: MediaType): Promise<boolean> {
  const base = folderPath.split('/').pop() || folderPath;
  const nextName = await promptDialog({
    title: 'Renomear Pasta',
    label: 'Novo nome da pasta',
    defaultValue: base,
    confirmLabel: 'Renomear',
  });
  if (!nextName?.trim() || nextName.trim() === base) return false;
  await mediaService.renameFolder(folderPath, nextName.trim(), activeCategory ?? 'IMAGE');
  return true;
}

async function confirmDeleteMediaFolder(folderPath: string, activeCategory?: MediaType): Promise<boolean> {
  const confirmed = await confirmDialog({
    title: 'Excluir Pasta',
    description: `Excluir a pasta "${folderPath}" e todo o seu conteúdo? Esta ação não pode ser desfeita.`,
    confirmLabel: 'Excluir Pasta',
    destructive: true,
  });
  if (!confirmed) return false;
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

function applyMediaBackground(item: MediaItem, filteredItems: MediaItem[]) {
  if (item.type === 'AUDIO') {
    mediaPlaybackStore.loadAndPlayAudio(
      item,
      filteredItems.filter(entry => entry.type === 'AUDIO'),
    );
    return;
  }
  const isVideo = item.type === 'VIDEO';
  const nextWallpaper = {
    type: isVideo ? ('video' as const) : ('image' as const),
    source: `/api/media/stream/${encodeURIComponent(item.id)}`,
    loop: isVideo,
    muted: true,
  };
  void displayService
    .getGlobalTheme()
    .then(currentTheme => displayService.saveGlobalTheme({ ...currentTheme, wallpaper: nextWallpaper }))
    .then(() => {
      toast.success(`"${item.name}" definido como papel de parede.`);
    })
    .catch(error => {
      const message = error instanceof Error ? error.message : 'Erro desconhecido';
      toast.error(`Falha ao definir papel de parede: ${message}`);
    });
}

async function confirmDeleteSingleMedia(): Promise<boolean> {
  return confirmDialog({
    title: 'Excluir Mídia',
    description: 'Deseja excluir este item de mídia?',
    confirmLabel: 'Excluir',
    destructive: true,
  });
}

/**
 * Exclui um ou mais itens de mídia solicitando confirmação do operador.
 *
 * @param ids - IDs dos itens a excluir.
 * @param onReload - Callback para recarregar o catálogo após exclusão.
 */
export async function deleteMediaBatchWithConfirm(ids: string[], onReload: () => void) {
  const firstId = ids[0];
  if (!firstId) return;
  const confirmed =
    ids.length === 1
      ? await confirmDeleteSingleMedia()
      : await confirmDialog({
          title: 'Excluir Mídias',
          description: `Excluir ${ids.length} itens selecionados?`,
          confirmLabel: 'Excluir Itens',
          destructive: true,
        });
  if (!confirmed) return;
  if (ids.length === 1) await mediaService.deleteItem(firstId);
  else await mediaService.deleteBatch(ids);
  onReload();
}

interface MediaGridActionDeps {
  activeCategory: MediaType | undefined;
  currentFolder: { value: string };
  isUploading: { value: boolean };
  dropTargetFolder: { value: string | null };
  filteredMedia: { value: MediaItem[] };
  clearSelection: () => void;
  invalidateCatalog: () => void;
  setCatalogData: (data: { items: MediaItem[]; folders: string[] }) => void;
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
    deps.invalidateCatalog();
  };

  return {
    handleApplyBackground: (item: MediaItem) => applyMediaBackground(item, deps.filteredMedia.value),
    uploadFiles: async (files: FileList | File[]) => {
      deps.isUploading.value = true;
      try {
        for (const file of Array.from(files)) {
          await mediaService.uploadFile(file, deps.currentFolder.value, deps.activeCategory, 'MEDIA');
        }
        deps.invalidateCatalog();
      } finally {
        deps.isUploading.value = false;
      }
    },
    handleCopyToScope: async (item: MediaItem, targetScope: BackgroundMediaScope) => {
      try {
        await mediaService.copyToScope(item.id, targetScope);
        deps.invalidateCatalog();
        const destinationLabel = targetScope === 'BIBLE_BG' ? 'Fundos da Bíblia' : 'Fundos de Louvor';
        toast.success(`"${item.name}" salvo em ${destinationLabel}.`);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Erro desconhecido';
        toast.error(`Falha ao copiar "${item.name}": ${message}`);
      }
    },
    handleDeleteMedia: async (itemId: string) => {
      if (!(await confirmDeleteSingleMedia())) return;
      await mediaService.deleteItem(itemId);
      deps.clearSelection();
      deps.invalidateCatalog();
    },
    handleBatchDelete: deps.handleBatchDelete,
    handleCreateFolder: async () => {
      if (await promptCreateMediaFolder(deps.currentFolder.value, deps.activeCategory)) deps.invalidateCatalog();
    },
    handleRenameMedia: async (item: MediaItem) => {
      if (await promptRenameMediaItem(item)) deps.invalidateCatalog();
    },
    handleRenameFolder: async (folderPath: string) => {
      if (await promptRenameMediaFolder(folderPath, deps.activeCategory)) deps.invalidateCatalog();
    },
    handleDeleteFolder: async (folderPath: string) => {
      if (!(await confirmDeleteMediaFolder(folderPath, deps.activeCategory))) return;
      if (deps.currentFolder.value === folderPath || deps.currentFolder.value.startsWith(`${folderPath}/`)) {
        deps.currentFolder.value = '';
      }
      deps.invalidateCatalog();
    },
    handleMoveItems,
    handleRescan: async () => {
      const refreshed = await mediaService.rescan(deps.activeCategory, 'MEDIA');
      deps.setCatalogData(refreshed);
    },
    handleOpenLocalFolder: (folderOverride?: string) =>
      mediaService.openLocalFolder(folderOverride ?? deps.currentFolder.value, deps.activeCategory, 'MEDIA'),
    handleRevealFile: (itemId: string) => mediaService.revealFile(itemId),
    handleFolderDropMove: (event: React.DragEvent, targetFolder: string) => {
      const ids = parseMediaMoveIds(event.dataTransfer.getData('application/cordis-move-ids'));
      if (ids) {
        event.preventDefault();
        event.stopPropagation();
        void handleMoveItems(ids, targetFolder);
      }
      deps.dropTargetFolder.value = null;
    },
  };
}
