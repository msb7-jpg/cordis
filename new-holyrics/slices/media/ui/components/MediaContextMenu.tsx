/**
 * @module slices/media/ui/components/MediaContextMenu
 * @description Menu de contexto rico compartilhado para espaço vazio, pastas, itens unitários e seleção em lote (FEAT-006, FEAT-007).
 */

import { ContextMenu } from '@ui/components/ui/context-menu';
import type { MediaContextMenuMode } from '../types/media-context-menu-types';
import { MediaContextItemSection } from './MediaContextItemSection';
import { MediaContextBatchSection } from './MediaContextBatchSection';
import { MediaContextCanvasSection, MediaContextFolderSection } from './MediaContextDirectorySections';

/** Propriedades do menu de contexto flutuante de mídias e arquivos. */
interface MediaContextMenuProps {
  mode: MediaContextMenuMode;
  posX: number;
  posY: number;
  currentFolder: string;
  availableFolders: string[];
  selectedCount?: number;
  folderPath?: string;
  itemLabel?: string;
  isAudioItem?: boolean;
  primaryActionLabel?: string;
  onClose: () => void;
  onCreateFolder: () => void;
  onOpenLocalFolder: (folder?: string) => void;
  onImportFiles: () => void;
  onRescan: () => void;
  onMoveBatch?: (targetFolder: string) => void;
  onDeleteBatch?: () => void;
  onProjectFullscreen?: () => void;
  onPrimaryAction?: () => void;
  onCopyToWorshipBg?: () => void;
  onCopyToBibleBg?: () => void;
  onPreviewItem?: () => void;
  onAddToLiturgy?: () => void;
  onRevealFile?: () => void;
  onRenameItem?: () => void;
  onDeleteItem?: () => void;
  onRenameFolder?: (folderPath: string) => void;
  onDeleteFolder?: (folderPath: string) => void;
}

function computeSafePosition(posX: number, posY: number) {
  if (typeof window === 'undefined') return { left: posX, top: posY };
  return {
    left: Math.min(posX, Math.max(8, window.innerWidth - 260)),
    top: Math.min(posY, Math.max(8, window.innerHeight - 280)),
  };
}

function renderMenuSection(props: MediaContextMenuProps, targetFolders: string[]) {
  switch (props.mode) {
    case 'canvas':
      return (
        <MediaContextCanvasSection
          currentFolder={props.currentFolder}
          onClose={props.onClose}
          onCreateFolder={props.onCreateFolder}
          onOpenLocalFolder={props.onOpenLocalFolder}
          onImportFiles={props.onImportFiles}
          onRescan={props.onRescan}
        />
      );
    case 'batch':
      return (
        <MediaContextBatchSection
          selectedCount={props.selectedCount ?? 0}
          currentFolder={props.currentFolder}
          targetFolders={targetFolders}
          onClose={props.onClose}
          onMoveBatch={props.onMoveBatch}
          onDeleteBatch={props.onDeleteBatch}
        />
      );
    case 'item':
      return (
        <MediaContextItemSection
          itemLabel={props.itemLabel}
          isAudioItem={props.isAudioItem ?? false}
          primaryActionLabel={props.primaryActionLabel}
          onClose={props.onClose}
          onProjectFullscreen={props.onProjectFullscreen}
          onPrimaryAction={props.onPrimaryAction}
          onCopyToWorshipBg={props.onCopyToWorshipBg}
          onCopyToBibleBg={props.onCopyToBibleBg}
          onPreviewItem={props.onPreviewItem}
          onAddToLiturgy={props.onAddToLiturgy}
          onRevealFile={props.onRevealFile}
          onRenameItem={props.onRenameItem}
          onDeleteItem={props.onDeleteItem}
        />
      );
    case 'folder':
      return (
        <MediaContextFolderSection
          folderPath={props.folderPath ?? ''}
          onClose={props.onClose}
          onOpenLocalFolder={props.onOpenLocalFolder}
          onRenameFolder={props.onRenameFolder}
          onDeleteFolder={props.onDeleteFolder}
        />
      );
  }
}

/**
 * Menu de contexto flutuante para operações em grade/lista de mídias e arquivos.
 */
export function MediaContextMenu(props: MediaContextMenuProps) {
  const position = computeSafePosition(props.posX, props.posY);
  const targetFolders = props.availableFolders.filter(entry => entry !== props.currentFolder);

  return (
    <ContextMenu testId="media-context-menu" width="lg" left={position.left} top={position.top} onClose={props.onClose}>
      {renderMenuSection(props, targetFolders)}
    </ContextMenu>
  );
}
