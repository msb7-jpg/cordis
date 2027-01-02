/**
 * @module slices/pptx/ui/components/pptx-files-menu-helpers
 * @description Helpers para construção das ações do menu de contexto do painel PPTX/PDF.
 */

import { toast } from '@ui/components/ui/sonner';
import type { PptxPresentation } from '../../contracts/pptx-contracts';
import type { usePptxFilesController } from '../hooks/usePptxFilesController';
import { pptxService } from '../services/pptx-service';

/** Controlador do painel PPTX sem refs de DOM. */
export type PptxPanelController = Omit<
  ReturnType<typeof usePptxFilesController>,
  'fileInputRef' | 'scrollContainerRef'
>;

function runRerenderAllBatch(): void {
  void pptxService
    .rerenderBatch('all')
    .then(result => {
      if (result.total === 0) {
        toast.info('Nenhuma apresentação encontrada para reprocessar.');
        return;
      }
      toast.info(`Reprocessando ${result.total} ${result.total === 1 ? 'apresentação' : 'apresentações'}...`);
    })
    .catch((error: unknown) => {
      const description = error instanceof Error ? error.message : 'Tente novamente em instantes.';
      toast.error('Falha ao iniciar reprocessamento em lote', { description });
    });
}

/**
 * Monta as ações agrupadas do menu de contexto de arquivos PPTX/PDF.
 *
 * @param controller - Estado e ações do controlador PPTX.
 * @param onAddToLiturgy - Callback opcional para enviar uma apresentação ao roteiro.
 * @param onPreviewDeck - Callback opcional para abrir a prévia em lightbox.
 * @returns Objeto de ações compatível com `MediaContextMenu`.
 */
export function buildPptxMenuActions(
  controller: PptxPanelController,
  onAddToLiturgy?: (deck: PptxPresentation) => void,
  onPreviewDeck?: (deck: PptxPresentation) => void,
) {
  const targetDeck = controller.contextMenu?.deck;
  const onClose = () => controller.setContextMenu(null);
  const onOpenLocalFolder = (folderOverride?: string) => void controller.handleOpenLocalFolder(folderOverride);
  const selectedList = Array.from(controller.selectedIds);
  return {
    onClose,
    canvas: {
      onCreateFolder: () => void controller.handleCreateFolder(),
      onOpenLocalFolder,
      onImportFiles: controller.openFilePicker,
      onRescan: () => void controller.handleRescan(),
      onRerenderAll: runRerenderAllBatch,
    },
    batch: {
      onMoveBatch: (folder: string) => void controller.handleMoveDecks(selectedList, folder),
      onDeleteBatch: () => void controller.handleDeleteBatch(selectedList).then(controller.clearSelection),
    },
    folder: {
      onOpenLocalFolder,
      onRenameFolder: (path: string) => void controller.handleRenameFolder(path),
      onDeleteFolder: (path: string) => void controller.handleDeleteFolder(path),
    },
    item: {
      onClose,
      onAddToLiturgy: targetDeck ? () => onAddToLiturgy?.(targetDeck) : undefined,
      onPreviewItem: targetDeck && onPreviewDeck ? () => onPreviewDeck(targetDeck) : undefined,
      onRevealFile: targetDeck ? () => void controller.handleRevealFile(targetDeck.id) : undefined,
      onRenameItem: targetDeck ? () => void controller.handleRenameDeck(targetDeck) : undefined,
      onDeleteItem: targetDeck ? () => void controller.handleDeleteDeck(targetDeck.id) : undefined,
    },
  };
}
