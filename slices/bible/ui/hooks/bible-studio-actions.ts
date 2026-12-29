/**
 * @module slices/bible/ui/hooks/bible-studio-actions
 * @description Construtor puro de ações de projeção, navegação e roteiro do `BibleStudioModal`.
 */

import type { BibleBookSummary, BibleLookupResponse, BibleSearchResult } from '../../contracts/bible-contracts';
import { buildRangeLookup, type VerseRangeBounds } from './verse-range-helpers';

/**
 * Opções de abertura de capítulo no `BibleStudioModal`.
 */
export interface OpenChapterOptions {
  focusVerse?: number;
  rangeEnd?: number;
  version?: string;
  dual?: string | null;
  projectIndex?: number;
  projectSelection?: boolean;
}

interface StudioActionDeps {
  currentLookup: BibleLookupResponse | null;
  activeBook: BibleBookSummary | null;
  activeChapter: number | null;
  allBooks: BibleBookSummary[];
  selectedRange: VerseRangeBounds | null;
  liveVerseNumber: number | null;
  isSameChapterLive?: boolean;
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
  setOptimisticLiveVerse?: (verseNumber: number | null) => void;
  openChapter: (bookNumber: number, chapter: number, opts?: OpenChapterOptions) => Promise<void>;
  onSelectWorkspaceLookup: (lookup: BibleLookupResponse, focusVerseIndex?: number) => void;
  onProjectLookup: (lookup: BibleLookupResponse, verseIndex: number) => void;
  onNavigateLiveSlide?: (slideIndex: number) => void;
  onChangeDualVersion: (nextDual: string | null) => void;
  onAddReferenceToLiturgy: (reference: string) => void;
}

const REPEAT_NAV_COALESCE_MS = 60;
let pendingRepeatTimer: ReturnType<typeof setTimeout> | null = null;
let pendingRepeatIndex: number | null = null;

function dispatchLiveSlide(handler: (slideIndex: number) => void, slideIndex: number, isRepeat: boolean): void {
  if (!isRepeat) {
    if (pendingRepeatTimer !== null) {
      clearTimeout(pendingRepeatTimer);
      pendingRepeatTimer = null;
      pendingRepeatIndex = null;
    }
    handler(slideIndex);
    return;
  }
  pendingRepeatIndex = slideIndex;
  if (pendingRepeatTimer !== null) return;
  pendingRepeatTimer = setTimeout(() => {
    const latest = pendingRepeatIndex;
    pendingRepeatTimer = null;
    pendingRepeatIndex = null;
    if (latest !== null) handler(latest);
  }, REPEAT_NAV_COALESCE_MS);
}

function stepToVerseInChapter(
  deps: StudioActionDeps,
  currentLookup: BibleLookupResponse,
  nextVerse: number,
  isRepeat: boolean,
): void {
  const nextIndex = Math.max(
    0,
    currentLookup.verses.findIndex(item => item.verse === nextVerse),
  );
  const hadDistinctLocalSelection =
    deps.selectedRange !== null &&
    deps.liveVerseNumber !== null &&
    (deps.selectedRange.start !== deps.liveVerseNumber || deps.selectedRange.end !== deps.liveVerseNumber);
  deps.setOptimisticLiveVerse?.(nextVerse);
  if (!hadDistinctLocalSelection) {
    deps.selectSingleVerse(nextVerse);
  }
  if (deps.isSameChapterLive && deps.onNavigateLiveSlide) {
    dispatchLiveSlide(deps.onNavigateLiveSlide, nextIndex, isRepeat);
  } else {
    deps.onSelectWorkspaceLookup(currentLookup, nextIndex);
    deps.onProjectLookup(currentLookup, nextIndex);
  }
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
    handleStepVerse: (delta: -1 | 1, isRepeat = false) => {
      if (!currentLookup || !activeBook || !activeChapter || deps.totalVerses === 0) return;
      const nextVerse = (deps.liveVerseNumber ?? selectedRange?.start ?? 1) + delta;
      if (nextVerse >= 1 && nextVerse <= deps.totalVerses) {
        stepToVerseInChapter(deps, currentLookup, nextVerse, isRepeat);
        return;
      }
      const nextChapter = activeChapter + delta;
      const canJumpChapter = !isRepeat && nextChapter >= 1 && nextChapter <= activeBook.chaptersCount;
      if (canJumpChapter) {
        void deps.openChapter(activeBook.number, nextChapter, {
          focusVerse: delta < 0 ? 999 : 1,
          projectSelection: true,
        });
      }
    },
    handleClickVerse: (verseNumber: number, isShiftKey: boolean) => {
      if (isShiftKey) deps.extendVerseRange(verseNumber, deps.totalVerses);
      else deps.selectSingleVerse(verseNumber);
    },
    handleProjectVerse: (verseIndex: number) => {
      if (!currentLookup) return;
      const targetVerse = currentLookup.verses[verseIndex]?.verse;
      if (targetVerse !== undefined) deps.setOptimisticLiveVerse?.(targetVerse);
      deps.onSelectWorkspaceLookup(currentLookup, verseIndex);
      deps.onProjectLookup(currentLookup, verseIndex);
    },
    handleProjectSelection: () => {
      if (!currentLookup) return;
      if (selectedRange && selectedRange.start < selectedRange.end) {
        const sliced = buildRangeLookup(currentLookup, selectedRange);
        deps.setOptimisticLiveVerse?.(sliced.verses[0]?.verse ?? selectedRange.start);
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
      const targetVerse = currentLookup.verses[idx]?.verse;
      if (targetVerse !== undefined) deps.setOptimisticLiveVerse?.(targetVerse);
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
