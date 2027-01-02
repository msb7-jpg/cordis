/**
 * @module slices/pptx/ui/components/PptxFilesContextMenu
 * @description Wrapper do menu de contexto rico para pastas, apresentações e seleção em lote na aba Arquivos.
 */

import { MediaContextMenu } from '@slices/media/ui/components/context-menu/MediaContextMenu';
import type { PptxPresentation } from '../../../contracts/pptx-contracts';
import { buildPptxMenuActions, type PptxPanelController } from '../../utils/pptx-files-menu-helpers';

interface PptxFilesContextMenuProps {
  controller: PptxPanelController;
  onAddToLiturgy?: (deck: PptxPresentation) => void;
  onPreviewDeck?: (deck: PptxPresentation) => void;
}

/**
 * Renderiza o menu de contexto contextualizado para o item ou lote selecionado.
 *
 * @param props - Controlador do painel e callbacks opcionais.
 * @returns Elemento do menu ou `null` quando fechado.
 */
export function PptxFilesContextMenu({ controller, onAddToLiturgy, onPreviewDeck }: PptxFilesContextMenuProps) {
  const menu = controller.contextMenu;
  if (!menu) return null;
  const { mode, posX, posY, folderPath, deck } = menu;
  return (
    <MediaContextMenu
      target={{
        mode,
        posX,
        posY,
        currentFolder: controller.currentFolder,
        availableFolders: controller.folders,
        selectedCount: controller.selectedIds.size,
        folderPath,
        itemLabel: deck?.title,
      }}
      actions={buildPptxMenuActions(controller, onAddToLiturgy, onPreviewDeck)}
    />
  );
}
