/**
 * @module slices/media/ui/components/media-grid-panel-helpers
 * @description Funções auxiliares para montagem de ações e estado do painel de grade de mídias.
 */

import type { MediaItem, MediaType } from '../../contracts/media-contracts';
import type { useMediaGridController } from '../hooks/useMediaGridController';
import type {
  MediaGridOverlaysActions,
  MediaGridToolbarActions,
  MediaGridToolbarState,
} from '../types/media-grid-types';

/**
 * Resolve o modo de status inicial da grade (carregando, erro, vazio ou pronto).
 * @param isLoading - Indica se a consulta está em carregamento.
 * @param isError - Indica se ocorreu erro de carregamento.
 * @param isEmpty - Indica se a listagem de mídias está vazia.
 * @returns Identificador do status visual ('loading', 'error', 'empty' ou null).
 */
export function resolveStatusMode(isLoading: boolean, isError: boolean, isEmpty: boolean) {
  if (isLoading) return 'loading';
  if (isError) return 'error';
  return isEmpty ? 'empty' : null;
}

type GridController = ReturnType<typeof useMediaGridController>;

/**
 * Monta as ações dos overlays da grade de mídias delegando para o controller.
 * @param controller - Instância do controller da grade de mídias.
 * @param onProjectMedia - Callback opcional para projetar mídia no telão.
 * @returns Objeto agrupado de ações dos overlays.
 */
export function createGridOverlayActions(
  controller: GridController,
  onProjectMedia?: (item: MediaItem) => void,
): MediaGridOverlaysActions {
  const { contextMenu, previewItem, marquee, actions } = controller;
  return {
    onCloseMenu: () => (contextMenu.value = null),
    onClosePreview: () => (previewItem.value = null),
    onOpenPreview: item => (previewItem.value = item),
    onCreateFolder: () => void actions.handleCreateFolder(),
    onOpenLocalFolder: folderOverride => void actions.handleOpenLocalFolder(folderOverride),
    onImportFiles: actions.openFilePicker,
    onRescan: () => void actions.handleRescan(),
    onMoveBatch: targetFolder => void actions.handleMoveItems(Array.from(marquee.selectedIds), targetFolder),
    onDeleteBatch: () => void actions.handleBatchDelete(Array.from(marquee.selectedIds)).then(marquee.clearSelection),
    onProjectMedia,
    onApplyBackground: actions.handleApplyBackground,
    onCopyToScope: (item, targetScope) => void actions.handleCopyToScope(item, targetScope),
    onRevealFile: itemId => void actions.handleRevealFile(itemId),
    onRenameMedia: item => void actions.handleRenameMedia(item),
    onDeleteMedia: itemId => void actions.handleDeleteMedia(itemId),
    onRenameFolder: path => void actions.handleRenameFolder(path),
    onDeleteFolder: path => void actions.handleDeleteFolder(path),
  };
}

/**
 * Monta as ações da barra de ferramentas da grade de mídias.
 * @param controller - Instância do controller da grade de mídias.
 * @returns Objeto agrupado de ações da barra de ferramentas.
 */
export function createGridToolbarActions(controller: GridController): MediaGridToolbarActions {
  const { selectedType, searchQuery, currentFolder, dropTargetFolder, marquee, actions } = controller;
  return {
    onSelectType: next => (selectedType.value = next),
    onSearchChange: query => (searchQuery.value = query),
    onSelectFolder: folder => (currentFolder.value = folder),
    onDropTargetChange: folder => (dropTargetFolder.value = folder),
    onFolderDropMove: actions.handleFolderDropMove,
    onUploadFiles: files => void actions.uploadFiles(files),
    onCreateFolder: () => void actions.handleCreateFolder(),
    onOpenLocalFolder: () => void actions.handleOpenLocalFolder(),
    onRescan: () => void actions.handleRescan(),
    onClearSelection: marquee.clearSelection,
  };
}

/**
 * Monta o estado da barra de ferramentas da grade de mídias a partir do controller.
 * @param controller - Instância do controller da grade de mídias.
 * @param filterType - Tipo de filtro de mídia aplicado na grade.
 * @returns Objeto agrupado de estado da barra de ferramentas.
 */
export function createGridToolbarState(
  controller: GridController,
  filterType: MediaType | 'ALL' | 'VISUAL',
): MediaGridToolbarState {
  return {
    filterType,
    selectedType: controller.effectiveSelectedType,
    searchQuery: controller.searchQuery.value,
    currentFolder: controller.currentFolder.value,
    immediateChildFoldersCount: controller.immediateChildFolders.length,
    selectedCount: controller.marquee.selectedIds.size,
    isUploading: controller.isUploading,
    dropTargetFolder: controller.dropTargetFolder.value,
    fileInputRef: controller.fileInputRef,
  };
}
