/**
 * @module slices/liturgy/ui/types/liturgy-column-types
 * @description Tipos e opções agrupadas para a coluna de liturgia e abas do operador.
 */

import type { ScreenState, BackgroundLayer } from '@cordis/core';
import type { Song, SongSearchResult } from '@slices/songs/contracts/song-contracts';
import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';
import type { PptxPresentation } from '@slices/pptx/contracts/pptx-contracts';
import type { MediaItem } from '@slices/media/contracts/media-contracts';
import type { LiturgyItem } from '../../contracts/liturgy-schema';

/** Opções de projeção e estado de tela para a coluna de liturgia. */
export interface LiturgyProjectionOptions {
  state: ScreenState;
  selectedLiturgyItemId?: string | null;
  onSelectItem?: (item: LiturgyItem) => void;
  onProjectItem?: (item: LiturgyItem) => void;
  onProjectMedia?: (item: MediaItem) => void;
  onSelectBackground?: (background: BackgroundLayer) => void;
  onSelectPptxDeck?: (deck: PptxPresentation) => void;
  onProjectPptxDeck?: (deck: PptxPresentation) => void;
}

/** Opções e handlers para a aba de músicas e letras. */
export interface LiturgySongOptions {
  selectedSong?: Song | null;
  songs?: SongSearchResult[];
  songQuery?: string;
  onChangeSongQuery?: (query: string) => void;
  isLoadingSongs?: boolean;
  selectedSongId?: string | null;
  onSelectSong?: (songId: string) => void;
  onProjectSong?: (songId: string) => void;
  onOpenSongImporter?: () => void;
  onOpenSongHistory?: () => void;
}

/** Opções e handlers de navegação bíblica na coluna de liturgia. */
export interface LiturgyBibleOptions {
  activeBible?: BibleLookupResponse | null;
  bibleLookupResult?: BibleLookupResponse | null;
  onSelectBible?: (lookup: BibleLookupResponse) => void;
  onOpenBibleExplorer?: () => void;
}
