/**
 * @module slices/media/ui/types/media-context-menu-types
 * @description Tipos compartilhados para o menu de contexto de mídias e arquivos.
 */

/** Modo de exibição do menu de contexto (espaço vazio, lote, item individual ou pasta). */
export type MediaContextMenuMode = 'canvas' | 'batch' | 'item' | 'folder';

/** Alvo e dados contextuais do menu de contexto de mídia. */
export interface MediaContextMenuTarget {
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
}

/** Ações de diretório no espaço vazio (canvas) do menu de contexto. */
interface MediaContextCanvasActions {
  onCreateFolder: () => void;
  onOpenLocalFolder: (folder?: string) => void;
  onImportFiles: () => void;
  onRescan: () => void;
  onRerenderAll?: () => void;
}

/** Ações de movimentação e exclusão em lote para múltiplos itens selecionados. */
interface MediaContextBatchActions {
  onMoveBatch?: (targetFolder: string) => void;
  onDeleteBatch?: () => void;
}

/** Ações contextuais para uma subpasta. */
interface MediaContextFolderActions {
  onOpenLocalFolder: (folder?: string) => void;
  onRenameFolder?: (folderPath: string) => void;
  onDeleteFolder?: (folderPath: string) => void;
}

/** Ações agrupadas por modo do menu de contexto de mídia. */
export interface MediaContextMenuActions {
  onClose: () => void;
  canvas?: MediaContextCanvasActions;
  batch?: MediaContextBatchActions;
  folder?: MediaContextFolderActions;
  item?: MediaContextItemActions;
}

/** Alvo e metadados de item individual do menu de contexto. */
export interface MediaContextItemTarget {
  itemLabel?: string;
  isAudioItem?: boolean;
  primaryActionLabel?: string;
}

/** Ações de item individual do menu de contexto. */
export interface MediaContextItemActions {
  onProjectFullscreen?: () => void;
  onPrimaryAction?: () => void;
  onCopyToWorshipBg?: () => void;
  onCopyToBibleBg?: () => void;
  onPreviewItem?: () => void;
  onAddToLiturgy?: () => void;
  onRevealFile?: () => void;
  onRenameItem?: () => void;
  onDeleteItem?: () => void;
  onClose: () => void;
}
