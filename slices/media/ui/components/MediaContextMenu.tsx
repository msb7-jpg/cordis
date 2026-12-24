/**
 * @module slices/media/ui/components/MediaContextMenu
 * @description Menu de contexto rico compartilhado para espaço vazio, pastas, itens unitários e seleção em lote (FEAT-006, FEAT-007).
 */

import { ContextMenu } from '@ui/components/ui/context-menu';
import type { MediaContextMenuTarget, MediaContextMenuActions } from '../types/media-context-menu-types';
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

function renderMenuSection(props: MediaContextMenuProps, targetFolders: string[]) {
  const { target, actions } = props;
  switch (target.mode) {
    case 'canvas':
      return (
        <MediaContextCanvasSection
          currentFolder={target.currentFolder}
          onClose={actions.onClose}
          onCreateFolder={actions.onCreateFolder}
          onOpenLocalFolder={actions.onOpenLocalFolder}
          onImportFiles={actions.onImportFiles}
          onRescan={actions.onRescan}
        />
      );
    case 'batch':
      return (
        <MediaContextBatchSection
          selectedCount={target.selectedCount ?? 0}
          currentFolder={target.currentFolder}
          targetFolders={targetFolders}
          onClose={actions.onClose}
          onMoveBatch={actions.onMoveBatch}
          onDeleteBatch={actions.onDeleteBatch}
        />
      );
    case 'item':
      return (
        <MediaContextItemSection
          target={{
            itemLabel: target.itemLabel,
            isAudioItem: target.isAudioItem ?? false,
            primaryActionLabel: target.primaryActionLabel,
          }}
          actions={{
            onClose: actions.onClose,
            onProjectFullscreen: actions.onProjectFullscreen,
            onPrimaryAction: actions.onPrimaryAction,
            onCopyToWorshipBg: actions.onCopyToWorshipBg,
            onCopyToBibleBg: actions.onCopyToBibleBg,
            onPreviewItem: actions.onPreviewItem,
            onAddToLiturgy: actions.onAddToLiturgy,
            onRevealFile: actions.onRevealFile,
            onRenameItem: actions.onRenameItem,
            onDeleteItem: actions.onDeleteItem,
          }}
        />
      );
    case 'folder':
      return (
        <MediaContextFolderSection
          folderPath={target.folderPath ?? ''}
          onClose={actions.onClose}
          onOpenLocalFolder={actions.onOpenLocalFolder}
          onRenameFolder={actions.onRenameFolder}
          onDeleteFolder={actions.onDeleteFolder}
        />
      );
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
