/**
 * @module slices/pptx/ui/types/pptx-files-types
 * @description Tipos e interfaces de estado e ações para a barra de ferramentas de arquivos PPTX/PDF.
 */

import type { DragEvent, RefObject } from 'react';

/**
 * Estado exibido e manipulado na barra de ferramentas do painel de arquivos PPTX/PDF.
 */
export interface PptxFilesToolbarState {
  searchQuery: string;
  currentFolder: string;
  immediateChildFoldersCount: number;
  selectedCount: number;
  isUploading: boolean;
  dropTargetFolder: string | null;
  fileInputRef: RefObject<HTMLInputElement | null>;
}

/**
 * Ações operacionais da barra de ferramentas do painel de arquivos PPTX/PDF.
 */
export interface PptxFilesToolbarActions {
  onSearchChange: (value: string) => void;
  onSelectFolder: (folder: string) => void;
  onDropTargetChange: (folder: string | null) => void;
  onFolderDropMove: (event: DragEvent, targetFolder: string) => void;
  onUploadFiles: (files: FileList) => void;
  onCreateFolder: () => void;
  onOpenLocalFolder: () => void;
  onRescan: () => void;
  onClearSelection: () => void;
}

/** Estado visual de renderização individual do card PPTX/PDF. */
export type PptxDeckRenderState = 'idle' | 'queued' | 'rendering';

/** Progresso de slides do deck atualmente em renderização. */
export interface PptxSlideProgress {
  current: number;
  total: number;
}
