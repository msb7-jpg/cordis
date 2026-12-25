/**
 * @module slices/songs/ui/types/song-editor-types
 * @description Tipos e interfaces de dados e ações para a aba do editor visual de músicas.
 */

import type { MediaItem } from '@slices/media/contracts/media-contracts';

/**
 * Dados de formulário e estado visual do editor de música.
 */
export interface SongEditorFormData {
  title: string;
  artist: string;
  rawLyrics: string;
  selectedBgId: string;
  defaultThemeBgId?: string | null;
  mediaItems: MediaItem[];
  liveSlides: string[][];
  selectedMediaBg: MediaItem | null;
  isEditing: boolean;
}

/**
 * Ações e manipuladores de alteração do formulário do editor de música.
 */
export interface SongEditorFormActions {
  onChangeTitle: (value: string) => void;
  onChangeArtist: (value: string) => void;
  onChangeLyrics: (value: string) => void;
  onChangeSelectedBgId: (value: string) => void;
  onSave: () => void;
}
