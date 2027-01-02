/**
 * @module slices/media/ui/components/MediaContextMenu
 * @description Menu de contexto rico compartilhado para espaço vazio, pastas, itens unitários e seleção em lote (FEAT-006, FEAT-007).
 */

import { ContextMenu } from '@ui/components/ui/context-menu';
import type { MediaContextMenuTarget, MediaContextMenuActions } from '../../types/media-context-menu-types';
import { MediaContextItemSection } from './MediaContextItemSection';
import { MediaContextBatchSection } from './MediaContextBatchSection';
import { MediaContextCanvasSection, MediaContextFolderSection } from './MediaContextDirectorySections';

/** Propriedades do menu de contexto flutuante de mídias e arquivos. */
interface MediaContextMenuProps {
  target: MediaContextMenuTarget;
  actions: MediaContextMenuActions;
}

function computeSafePosition(posX: number, posY: number) {
  if (typeof window === 'undefined') return { left: posX, top: posY };
  return {
    left: Math.min(posX, Math.max(8, window.innerWidth - 260)),
    top: Math.min(posY, Math.max(8, window.innerHeight - 280)),
  };
}

function renderCanvasSection({ target, actions }: MediaContextMenuProps) {
  if (!actions.canvas) return null;
  return (
    <MediaContextCanvasSection
      currentFolder={target.currentFolder}
      onClose={actions.onClose}
      onCreateFolder={actions.canvas.onCreateFolder}
      onOpenLocalFolder={actions.canvas.onOpenLocalFolder}
      onImportFiles={actions.canvas.onImportFiles}
      onRescan={actions.canvas.onRescan}
      onRerenderAll={actions.canvas.onRerenderAll}
    />
  );
}

function renderBatchSection({ target, actions }: MediaContextMenuProps, targetFolders: string[]) {
  if (!actions.batch) return null;
  return (
    <MediaContextBatchSection
      selectedCount={target.selectedCount ?? 0}
      currentFolder={target.currentFolder}
      targetFolders={targetFolders}
      onClose={actions.onClose}
      onMoveBatch={actions.batch.onMoveBatch}
      onDeleteBatch={actions.batch.onDeleteBatch}
    />
  );
}

function renderItemSection({ target, actions }: MediaContextMenuProps) {
  if (!actions.item) return null;
  return (
    <MediaContextItemSection
      target={{
        itemLabel: target.itemLabel,
        isAudioItem: target.isAudioItem ?? false,
        primaryActionLabel: target.primaryActionLabel,
      }}
      actions={actions.item}
    />
  );
}

function renderFolderSection({ target, actions }: MediaContextMenuProps) {
  if (!actions.folder) return null;
  return (
    <MediaContextFolderSection
      folderPath={target.folderPath ?? ''}
      onClose={actions.onClose}
      onOpenLocalFolder={actions.folder.onOpenLocalFolder}
      onRenameFolder={actions.folder.onRenameFolder}
      onDeleteFolder={actions.folder.onDeleteFolder}
    />
  );
}

function renderMenuSection(props: MediaContextMenuProps, targetFolders: string[]) {
  switch (props.target.mode) {
    case 'canvas':
      return renderCanvasSection(props);
    case 'batch':
      return renderBatchSection(props, targetFolders);
    case 'item':
      return renderItemSection(props);
    case 'folder':
      return renderFolderSection(props);
  }
}

/**
 * Menu de contexto flutuante para operações em grade/lista de mídias e arquivos.
 */
export function MediaContextMenu(props: MediaContextMenuProps) {
  const { target, actions } = props;
  const position = computeSafePosition(target.posX, target.posY);
  const targetFolders = target.availableFolders.filter(entry => entry !== target.currentFolder);

  return (
    <ContextMenu
      testId="media-context-menu"
      width="lg"
      left={position.left}
      top={position.top}
      onClose={actions.onClose}
    >
      {renderMenuSection(props, targetFolders)}
    </ContextMenu>
  );
}
