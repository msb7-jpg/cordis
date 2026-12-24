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

/** Ações disparadas pelo menu de contexto de mídia. */
export interface MediaContextMenuActions {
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
