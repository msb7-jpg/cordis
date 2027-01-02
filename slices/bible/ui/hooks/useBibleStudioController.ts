/**
 * @module slices/bible/ui/hooks/useBibleStudioController
 * @description Headless controller do `BibleStudioModal` (busca, desambiguação, 3 cliques, intervalo X–Y e projeção).
 */

import type { ScreenState } from '@cordis/core';
import { useSignal } from '@preact/signals-react';
import type { BibleLookupResponse } from '../../contracts/bible-contracts';
import { useBibleBooksQuery, useBibleSuggestQuery, useBibleVersionsQuery } from '../queries/bible-queries';
import { buildBibleStudioActions } from '../utils/bible-studio-actions';
import {
  createOpenChapterHandler,
  createVersionSetter,
  resolveLookupMeta,
  resolveSuggestViewFields,
} from '../utils/bible-studio-controller-helpers';
import {
  filterBooksByTestament,
  resolveLiveVerseNumber,
  type BibleBookDisplayMode,
  type BibleTestamentFilter,
} from '../utils/bible-studio-helpers';
import { useBibleStudioEffects } from './useBibleStudioEffects';
import { useVerseRangeSelection } from './useVerseRangeSelection';

interface UseBibleStudioControllerOptions {
  isOpen: boolean;
  state: ScreenState;
  initialLookup: BibleLookupResponse | null;
  initialDualVersion: string | null;
  onSelectWorkspaceLookup: (lookup: BibleLookupResponse, focusVerseIndex?: number) => void;
  onProjectLookup: (lookup: BibleLookupResponse, verseIndex: number) => void;
  onNavigateLiveSlide?: (slideIndex: number) => void;
  onAddToLiturgy: (reference: string, version: string, dualVersion?: string) => void;
  onChangeDualVersion: (nextDualVersion: string | null) => void;
}

function resolveBibleLiveState(
  state: UseBibleStudioControllerOptions['state'],
  lookup: BibleLookupResponse | null,
  optimistic: { chapterKey: string; verse: number } | null,
) {
  const serverLiveVerse = resolveLiveVerseNumber(state, lookup);
  const currentChapterKey = lookup ? `${lookup.version}:${lookup.book}:${lookup.chapter}` : '';
  const isSameChapterLive = Boolean(
    lookup &&
      state.mode === 'BIBLE' &&
      state.activeItemId === `bible_${lookup.reference}` &&
      state.foreground.totalSlides === lookup.verses.length,
  );
  const liveVerseNumber =
    optimistic && optimistic.chapterKey === currentChapterKey ? optimistic.verse : serverLiveVerse;
  return { serverLiveVerse, currentChapterKey, isSameChapterLive, liveVerseNumber };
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
  const optimisticLive = useSignal<{ chapterKey: string; verse: number } | null>(null);
  const isLoadingChapter = useSignal(false);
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
    onSelectWorkspaceLookup: options.onSelectWorkspaceLookup,
    onProjectLookup: options.onProjectLookup,
  });

  const meta = resolveLookupMeta(currentLookup.value, allBooks, range);
  const { serverLiveVerse, currentChapterKey, isSameChapterLive, liveVerseNumber } = resolveBibleLiveState(
    options.state,
    currentLookup.value,
    optimisticLive.value,
  );
  const setOptimisticLiveVerse = (verse: number | null) => {
    optimisticLive.value = verse !== null && currentChapterKey ? { chapterKey: currentChapterKey, verse } : null;
  };
  const handleAddReferenceToLiturgy = (reference: string) => {
    options.onAddToLiturgy(reference, selectedVersion.value, dualVersion.value || undefined);
    feedbackMessage.value = `Adicionado ao Roteiro: ${reference}`;
  };

  const actions = buildBibleStudioActions({
    currentLookup: currentLookup.value,
    allBooks,
    selectedRange: range.selectedRange,
    liveVerseNumber,
    isSameChapterLive,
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
    setOptimisticLiveVerse,
    openChapter,
    onSelectWorkspaceLookup: options.onSelectWorkspaceLookup,
    onProjectLookup: options.onProjectLookup,
    onNavigateLiveSlide: options.onNavigateLiveSlide,
    onChangeDualVersion: options.onChangeDualVersion,
    onAddReferenceToLiturgy: handleAddReferenceToLiturgy,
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
    feedbackMessage,
    optimisticLive,
    serverLiveVerse,
    currentChapterKey,
    suggestBookNumber: suggestData?.selectedBookNumber,
    suggestChapter: suggestData?.parsedChapter,
    suggestVerseStart: suggestData?.parsedVerseStart,
    suggestVerseEnd: suggestData?.parsedVerseEnd,
    openChapter,
    onStepVerse: actions.handleStepVerse,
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
    liveVerseNumber,
    currentLookup: currentLookup.value,
    isLoadingBooks: booksQuery.isPending,
    isLoadingChapter: isLoadingChapter.value,
    isLoadingSuggest: suggestQuery.isFetching,
    testamentFilter: testamentFilter.value,
    setTestamentFilter: (next: BibleTestamentFilter) => (testamentFilter.value = next),
    bookDisplayMode: bookDisplayMode.value,
    setBookDisplayMode: (next: BibleBookDisplayMode) => (bookDisplayMode.value = next),
    feedbackMessage: feedbackMessage.value,
    ...resolveSuggestViewFields(searchQuery.value, preferredBookNumber.value, suggestData),
    range,
    openChapter,
    handleAddReferenceToLiturgy,
    ...actions,
  };
}
