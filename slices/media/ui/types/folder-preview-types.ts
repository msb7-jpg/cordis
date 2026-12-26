/**
 * @module slices/media/ui/types/folder-preview-types
 * @description Tipos de pré-visualização para cartões unificados de pasta (Imagens, Vídeos, Áudio e Slides).
 */

/** Item de pré-visualização exibido espiando pela borda superior da pasta. */
export interface FolderPreviewEntry {
  key: string;
  kind: 'image' | 'audio' | 'slide';
  src?: string;
}
