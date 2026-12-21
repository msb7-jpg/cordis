/**
 * @module slices/bible/ui/hooks/useBibleStudioController
 * @description Headless controller do `BibleStudioModal` (busca, desambiguação, 3 cliques, intervalo X–Y e projeção).
 */

import { useSignal, type Signal } from '@preact/signals-react';
import type { BibleBookSummary, BibleLookupResponse, BibleSuggestResponse } from '../../contracts/bible-contracts';
import { useBibleBooksQuery, useBibleSuggestQuery, useBibleVersionsQuery } from '../queries/bible-queries';
import { bibleService } from '../services/bible-service';
import { buildBibleStudioActions, type OpenChapterOptions } from './bible-studio-actions';
import { filterBooksByTestament, type BibleBookDisplayMode, type BibleTestamentFilter } from './bible-studio-helpers';
import { useBibleStudioEffects } from './useBibleStudioEffects';
import { useVerseRangeSelection } from './useVerseRangeSelection';
import { formatVerseSelectionReference } from './verse-range-helpers';

interface UseBibleStudioControllerOptions {
  isOpen: boolean;
  initialLookup: BibleLookupResponse | null;
  initialDualVersion: string | null;
  onSelectWorkspaceLookup: (lookup: BibleLookupResponse, focusVerseIndex?: number) => void;
  onProjectLookup: (lookup: BibleLookupResponse, verseIndex: number) => void;
  onAddToLiturgy: (reference: string, version: string, dualVersion?: string) => void;
  onChangeDualVersion: (nextDualVersion: string | null) => void;
}

function applyChapterRangeSelection(
  range: ReturnType<typeof useVerseRangeSelection>,
  totalVerses: number,
  opts?: OpenChapterOptions,
): void {
  if (opts?.focusVerse !== undefined && opts.rangeEnd !== undefined) {
    range.setRange(opts.focusVerse, opts.rangeEnd, totalVerses);
  } else if (opts?.focusVerse !== undefined) {
    range.selectSingle(opts.focusVerse);
  } else {
    range.clearRange();
  }
}

function createOpenChapterHandler(params: {
  isLoadingChapter: Signal<boolean>;
  currentLookup: Signal<BibleLookupResponse | null>;
  selectedVersion: Signal<string>;
  dualVersion: Signal<string | null>;
  range: ReturnType<typeof useVerseRangeSelection>;
  onProjectLookup: (lookup: BibleLookupResponse, verseIndex: number) => void;
}) {
  return async (bookNumber: number, chapter: number, opts?: OpenChapterOptions) => {
    params.isLoadingChapter.value = true;
    try {
      const activeDual = opts?.dual !== undefined ? opts.dual : params.dualVersion.value;
      const lookup = await bibleService.getChapter(
        bookNumber,
        chapter,
        opts?.version ?? params.selectedVersion.value,
        activeDual || undefined,
      );
      params.currentLookup.value = lookup;
      applyChapterRangeSelection(params.range, lookup.verses.length, opts);
      if (opts?.projectIndex !== undefined) params.onProjectLookup(lookup, opts.projectIndex);
    } finally {
      params.isLoadingChapter.value = false;
    }
  };
}

function createVersionSetter(
  selectedVersion: Signal<string>,
  dualVersion: Signal<string | null>,
  onChangeDualVersion: (nextDual: string | null) => void,
) {
  return (nextVersion: string) => {
    selectedVersion.value = nextVersion;
    if (dualVersion.value === nextVersion) {
      dualVersion.value = null;
      onChangeDualVersion(null);
    }
  };
}

function resolveLookupMeta(
  lookup: BibleLookupResponse | null,
  allBooks: BibleBookSummary[],
  range: ReturnType<typeof useVerseRangeSelection>,
) {
  if (!lookup) {
    return { activeBook: null, activeChapter: null, totalVerses: 0, targetReferenceLabel: '' };
  }
  const activeBook = allBooks.find(book => book.name.toLowerCase() === lookup.book.toLowerCase()) ?? null;
  const totalVerses = lookup.verses.length;
  return {
    activeBook,
    activeChapter: lookup.chapter,
    totalVerses,
    targetReferenceLabel: formatVerseSelectionReference(lookup.book, lookup.chapter, range.selectedRange, totalVerses),
  };
}

function resolveSuggestViewFields(
  searchQuery: string,
  preferredBookNumber: number | undefined,
  suggestData: BibleSuggestResponse | undefined,
) {
  return {
    hasKeywordSearch: searchQuery.trim().length > 0 && !suggestData?.parsedChapter,
    suggestedBooks: suggestData?.books ?? [],
    suggestedVerses: suggestData?.verses ?? [],
    isAmbiguousBook: Boolean(suggestData?.isAmbiguousBook),
    preferredBookNumber: preferredBookNumber ?? suggestData?.selectedBookNumber,
  };
}

/**
 * Orquestra estado e ações do `BibleStudioModal` mantendo a camada visual declarativa.
 *
 * @param options - Callbacks de projeção, workspace e roteiro litúrgico.
 * @returns Estado reativo e manipuladores do modal.
 */
export function useBibleStudioController(options: UseBibleStudioControllerOptions) {
  const searchQuery = useSignal('');
  const debouncedQuery = useSignal('');
  const preferredBookNumber = useSignal<number | undefined>(undefined);
  const selectedVersion = useSignal(options.initialLookup?.version || 'ACF');
  const dualVersion = useSignal<string | null>(options.initialDualVersion);
  const testamentFilter = useSignal<BibleTestamentFilter>('ALL');
  const bookDisplayMode = useSignal<BibleBookDisplayMode>('ABBREV');
  const currentLookup = useSignal<BibleLookupResponse | null>(null);
  const isLoadingChapter = useSignal(false);
  const isFastLookupOpen = useSignal(false);
  const feedbackMessage = useSignal<string | null>(null);

  const range = useVerseRangeSelection();
  const versionsQuery = useBibleVersionsQuery();
  const booksQuery = useBibleBooksQuery(selectedVersion.value);
  const suggestQuery = useBibleSuggestQuery(debouncedQuery.value, selectedVersion.value, 30, preferredBookNumber.value);
  const allBooks = booksQuery.data ?? [];
  const suggestData = suggestQuery.data;

  const openChapter = createOpenChapterHandler({
    isLoadingChapter,
    currentLookup,
    selectedVersion,
    dualVersion,
    range,
    onProjectLookup: options.onProjectLookup,
  });

  useBibleStudioEffects({
    isOpen: options.isOpen,
    allBooks,
    initialLookup: options.initialLookup,
    initialDualVersion: options.initialDualVersion,
    searchQuery,
    debouncedQuery,
    selectedVersion,
    dualVersion,
    isFastLookupOpen,
    feedbackMessage,
    suggestBookNumber: suggestData?.selectedBookNumber,
    suggestChapter: suggestData?.parsedChapter,
    suggestVerseStart: suggestData?.parsedVerseStart,
    suggestVerseEnd: suggestData?.parsedVerseEnd,
    openChapter,
  });

  const meta = resolveLookupMeta(currentLookup.value, allBooks, range);
  const handleAddReferenceToLiturgy = (reference: string) => {
    options.onAddToLiturgy(reference, selectedVersion.value, dualVersion.value || undefined);
    feedbackMessage.value = `Adicionado ao Roteiro: ${reference}`;
  };

  const actions = buildBibleStudioActions({
    currentLookup: currentLookup.value,
    allBooks,
    selectedRange: range.selectedRange,
    ...meta,
    parsedChapter: suggestData?.parsedChapter,
    parsedVerseStart: suggestData?.parsedVerseStart,
    parsedVerseEnd: suggestData?.parsedVerseEnd,
    setSearchQuery: value => (searchQuery.value = value),
    setPreferredBookNumber: num => (preferredBookNumber.value = num),
    setSelectedVersion: createVersionSetter(selectedVersion, dualVersion, options.onChangeDualVersion),
    setDualVersion: nextDual => (dualVersion.value = nextDual),
    selectSingleVerse: range.selectSingle,
    extendVerseRange: range.extendTo,
    openChapter,
    onSelectWorkspaceLookup: options.onSelectWorkspaceLookup,
    onProjectLookup: options.onProjectLookup,
    onChangeDualVersion: options.onChangeDualVersion,
    onAddReferenceToLiturgy: handleAddReferenceToLiturgy,
  });

  return {
    searchQuery: searchQuery.value,
    setSearchQuery: (value: string) => ((searchQuery.value = value), (preferredBookNumber.value = undefined)),
    clearSearch: () => ((searchQuery.value = ''), (preferredBookNumber.value = undefined)),
    selectedVersion: selectedVersion.value,
    dualVersion: dualVersion.value,
    versions: versionsQuery.data ?? [],
    allBooks,
    filteredBooks: filterBooksByTestament(allBooks, testamentFilter.value),
    ...meta,
    currentLookup: currentLookup.value,
    isLoadingBooks: booksQuery.isPending,
    isLoadingChapter: isLoadingChapter.value,
    isLoadingSuggest: suggestQuery.isFetching,
    testamentFilter: testamentFilter.value,
    setTestamentFilter: (next: BibleTestamentFilter) => (testamentFilter.value = next),
    bookDisplayMode: bookDisplayMode.value,
    setBookDisplayMode: (next: BibleBookDisplayMode) => (bookDisplayMode.value = next),
    isFastLookupOpen: isFastLookupOpen.value,
    setFastLookupOpen: (open: boolean) => (isFastLookupOpen.value = open),
    feedbackMessage: feedbackMessage.value,
    ...resolveSuggestViewFields(searchQuery.value, preferredBookNumber.value, suggestData),
    range,
    openChapter,
    handleAddReferenceToLiturgy,
    ...actions,
  };
}
