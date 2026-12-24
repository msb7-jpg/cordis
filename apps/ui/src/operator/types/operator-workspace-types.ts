/**
 * @module ui/operator/types/operator-workspace-types
 * @description Tipos agrupados de opções e manipuladores para o painel central do console do operador.
 */

import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';
import type { LiturgyItem } from '@slices/liturgy/contracts/liturgy-schema';
import type { PptxPresentation } from '@slices/pptx/contracts/pptx-contracts';
import type { Song } from '@slices/songs/contracts/song-contracts';
import type { WorkspaceItem } from '../hooks/operator-projection-helpers';

/**
 * Opções e manipuladores de ações para músicas no workspace.
 */
export interface WorkspaceSongOptions {
  currentSong: Song | null | undefined;
  isLoadingSongDetail: boolean;
  onProjectSongStanza: (song: Song, stanzaIndex: number) => void;
  onEditSong: (song: Song) => void;
}

/**
 * Opções e manipuladores de ações para passagens bíblicas no workspace.
 */
export interface WorkspaceBibleOptions {
  activeBible: BibleLookupResponse | null;
  dualBibleVersion: string | null;
  onChangeDualVersion: (nextDualVersion: string | null) => Promise<void>;
  onSelectBible: (lookup: BibleLookupResponse, focusVerseIndex?: number) => void;
  onProjectBibleVerse: (lookup: BibleLookupResponse, verseIndex: number) => void;
  onAddBibleToLiturgy: (reference: string, version: string, dualVersion?: string) => void;
  onOpenBibleStudio?: () => void;
}

/**
 * Opções e manipuladores de ações para textos, notas e apresentações PPTX no workspace.
 */
export interface WorkspaceTextPptxOptions {
  onProjectTextSlide: (item: Extract<WorkspaceItem, { type: 'TEXT' }>, slideIndex: number) => void;
  onEditNote: (note: Extract<LiturgyItem, { type: 'TEXT' }>) => void;
  onDeckRerendered?: (deck: PptxPresentation) => void;
}
