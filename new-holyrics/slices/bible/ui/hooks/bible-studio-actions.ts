/**
 * @module slices/bible/ui/hooks/bible-studio-actions
 * @description Construtor puro de ações de projeção, navegação e roteiro do `BibleStudioModal`.
 */

import type { BibleBookSummary, BibleLookupResponse, BibleSearchResult } from '../../contracts/bible-contracts';
import type { FastLookupCommitAction } from './useBibleFastLookup';
import { buildRangeLookup, formatVerseSelectionReference, type VerseRangeBounds } from './verse-range-helpers';

/**
 * Opções de abertura de capítulo no `BibleStudioModal`.
 */
export interface OpenChapterOptions {
  focusVerse?: number;
  rangeEnd?: number;
  version?: string;
  dual?: string | null;
  projectIndex?: number;
}

interface StudioActionDeps {
  currentLookup: BibleLookupResponse | null;
  activeBook: BibleBookSummary | null;
  activeChapter: number | null;
  allBooks: BibleBookSummary[];
  selectedRange: VerseRangeBounds | null;
  totalVerses: number;
  targetReferenceLabel: string;
  parsedChapter?: number;
  parsedVerseStart?: number;
  parsedVerseEnd?: number;
  setSearchQuery: (value: string) => void;
  setPreferredBookNumber: (bookNumber: number | undefined) => void;
  setSelectedVersion: (version: string) => void;
  setDualVersion: (dual: string | null) => void;
  selectSingleVerse: (verseNumber: number) => void;
  extendVerseRange: (verseNumber: number, maxVerse: number) => void;
  openChapter: (bookNumber: number, chapter: number, opts?: OpenChapterOptions) => Promise<void>;
  onSelectWorkspaceLookup: (lookup: BibleLookupResponse, focusVerseIndex?: number) => void;
  onProjectLookup: (lookup: BibleLookupResponse, verseIndex: number) => void;
  onChangeDualVersion: (nextDual: string | null) => void;
  onAddReferenceToLiturgy: (reference: string) => void;
}

/**
 * Constrói os handlers de interação do `BibleStudioModal` mantendo o hook principal abaixo de 200 linhas.
 *
 * @param deps - Estado atual e setters do controlador do modal.
 * @returns Objeto de ações prontas para ligação com os componentes visuais.
 */
export function buildBibleStudioActions(deps: StudioActionDeps) {
  const { currentLookup, activeBook, activeChapter, selectedRange } = deps;

  return {
    handlePickDisambiguationBook: (book: BibleBookSummary) => {
      deps.setPreferredBookNumber(book.number);
      void deps.openChapter(book.number, deps.parsedChapter ?? 1, {
        focusVerse: deps.parsedVerseStart,
        rangeEnd: deps.parsedVerseEnd,
      });
    },
    handleStepChapter: (delta: -1 | 1) => {
      if (!activeBook || !activeChapter) return;
      const next = activeChapter + delta;
      if (next >= 1 && next <= activeBook.chaptersCount) void deps.openChapter(activeBook.number, next);
    },
    handleClickVerse: (verseNumber: number, isShiftKey: boolean) => {
      if (isShiftKey) deps.extendVerseRange(verseNumber, deps.totalVerses);
      else deps.selectSingleVerse(verseNumber);
    },
    handleProjectVerse: (verseIndex: number) => {
      if (!currentLookup) return;
      deps.onSelectWorkspaceLookup(currentLookup, verseIndex);
      deps.onProjectLookup(currentLookup, verseIndex);
    },
    handleProjectSelection: () => {
      if (!currentLookup) return;
      if (selectedRange && selectedRange.start < selectedRange.end) {
        const sliced = buildRangeLookup(currentLookup, selectedRange);
        deps.onSelectWorkspaceLookup(sliced, 0);
        deps.onProjectLookup(sliced, 0);
        return;
      }
      const idx = selectedRange
        ? Math.max(
            0,
            currentLookup.verses.findIndex(item => item.verse === selectedRange.start),
          )
        : 0;
      deps.onSelectWorkspaceLookup(currentLookup, idx);
      deps.onProjectLookup(currentLookup, idx);
    },
    handleSelectKeywordResult: (result: BibleSearchResult, projectImmediately: boolean) => {
      const matched = deps.allBooks.find(book => book.name.toLowerCase() === result.bookName.toLowerCase());
      if (!matched) return;
      deps.setSearchQuery('');
      deps.setPreferredBookNumber(undefined);
      void deps.openChapter(matched.number, result.chapter, {
        focusVerse: result.verse,
        projectIndex: projectImmediately ? Math.max(0, result.verse - 1) : undefined,
      });
    },
    handleCommitFastLookup: (
      payload: { book: BibleBookSummary; chapter: number; verseStart?: number; verseEnd?: number },
      action: FastLookupCommitAction,
    ) => {
      const bounds =
        payload.verseStart !== undefined
          ? { start: payload.verseStart, end: payload.verseEnd ?? payload.verseStart }
          : null;
      if (action === 'ADD_TO_LITURGY') {
        deps.onAddReferenceToLiturgy(formatVerseSelectionReference(payload.book.name, payload.chapter, bounds, 0));
      }
      void deps.openChapter(payload.book.number, payload.chapter, {
        focusVerse: payload.verseStart,
        rangeEnd: payload.verseEnd,
        projectIndex: action === 'PROJECT' ? Math.max(0, (payload.verseStart ?? 1) - 1) : undefined,
      });
    },
    handleChangeVersion: (nextVersion: string) => {
      deps.setSelectedVersion(nextVersion);
      if (activeBook && activeChapter) {
        void deps.openChapter(activeBook.number, activeChapter, {
          focusVerse: selectedRange?.start,
          rangeEnd: selectedRange?.end,
          version: nextVersion,
        });
      }
    },
    handleChangeDualVersion: (nextDual: string | null) => {
      deps.setDualVersion(nextDual);
      deps.onChangeDualVersion(nextDual);
      if (activeBook && activeChapter) {
        void deps.openChapter(activeBook.number, activeChapter, {
          focusVerse: selectedRange?.start,
          rangeEnd: selectedRange?.end,
          dual: nextDual,
        });
      }
    },
    handleAddSelectionToLiturgy: () => {
      if (deps.targetReferenceLabel) deps.onAddReferenceToLiturgy(deps.targetReferenceLabel);
    },
  };
}
