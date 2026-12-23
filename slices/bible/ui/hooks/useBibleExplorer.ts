/**
 * @module slices/bible/ui/hooks/useBibleExplorer
 * @description Headless controller compartilhado para busca inteligente com desambiguação e navegação 3-cliques (mobile).
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import type { BibleBookSummary, BibleLookupResponse, BibleSearchResult } from '../../contracts/bible-contracts';
import { useBibleBooksQuery, useBibleSuggestQuery, useBibleVersionsQuery } from '../queries/bible-queries';
import { bibleService } from '../services/bible-service';

/**
 * Filtro de testamento da grade de livros bíblicos.
 */
export type TestamentFilter = 'ALL' | 'AT' | 'NT';

/**
 * Opções de integração do explorador bíblico unificado.
 */
interface UseBibleExplorerOptions {
  initialVersion?: string;
  onSelectLookup?: (lookup: BibleLookupResponse, focusVerseIndex?: number) => void;
  onProjectLookup?: (lookup: BibleLookupResponse, verseIndex: number) => void;
}

const OLD_TESTAMENT_CODES: ReadonlySet<string> = new Set(['AT', 'OT']);
const NEW_TESTAMENT_CODES: ReadonlySet<string> = new Set(['NT']);

function matchesTestament(testament: string, filter: TestamentFilter): boolean {
  if (filter === 'ALL') return true;
  const upper = testament.toUpperCase();
  if (filter === 'AT') return OLD_TESTAMENT_CODES.has(upper) || upper.includes('ANTIGO');
  return NEW_TESTAMENT_CODES.has(upper) || upper.includes('NOVO');
}

/**
 * Gerencia consulta progressiva, desambiguação sem redigitar, tradução, livros, capítulos e intervalos.
 *
 * @param options - Callbacks opcionais de abertura no workspace ou projeção imediata.
 * @returns Estado reativo e ações do explorador bíblico.
 */
export function useBibleExplorer(options: UseBibleExplorerOptions) {
  const searchQuery = useSignal('');
  const debouncedQuery = useSignal('');
  const preferredBookNumber = useSignal<number | undefined>(undefined);
  const selectedVersion = useSignal(options.initialVersion ?? 'ACF');
  const testamentFilter = useSignal<TestamentFilter>('ALL');
  const selectedBook = useSignal<BibleBookSummary | null>(null);
  const selectedChapter = useSignal<number | null>(null);
  const isLoadingChapter = useSignal(false);

  const rawQuery = searchQuery.value;
  useEffect(() => {
    const timer = setTimeout(() => {
      debouncedQuery.value = rawQuery;
    }, 120);
    return () => clearTimeout(timer);
  }, [rawQuery, debouncedQuery]);

  const versionsQuery = useBibleVersionsQuery();
  const booksQuery = useBibleBooksQuery(selectedVersion.value);
  const suggestQuery = useBibleSuggestQuery(debouncedQuery.value, selectedVersion.value, 25, preferredBookNumber.value);

  const filteredBooks = (booksQuery.data ?? []).filter(book => matchesTestament(book.testament, testamentFilter.value));

  const openChapter = async (book: BibleBookSummary, chapter: number, projectFirst = false) => {
    selectedBook.value = book;
    selectedChapter.value = chapter;
    isLoadingChapter.value = true;
    try {
      const lookup = await bibleService.getChapter(book.number, chapter, selectedVersion.value);
      options.onSelectLookup?.(lookup, 0);
      if (projectFirst) options.onProjectLookup?.(lookup, 0);
    } finally {
      isLoadingChapter.value = false;
    }
  };

  const resolveVerseLookup = async (result: BibleSearchResult) => {
    const books = booksQuery.data ?? [];
    const matchedBook = books.find(book => book.name.toLowerCase() === result.bookName.toLowerCase());
    if (matchedBook) {
      const chapterLookup = await bibleService.getChapter(matchedBook.number, result.chapter, selectedVersion.value);
      const verseIndex = Math.max(
        0,
        chapterLookup.verses.findIndex(entry => entry.verse === result.verse),
      );
      return { lookup: chapterLookup, verseIndex };
    }
    const fallback = await bibleService.lookup(result.reference, selectedVersion.value);
    return fallback ? { lookup: fallback, verseIndex: 0 } : null;
  };

  const handleSelectVerse = async (result: BibleSearchResult, projectImmediately = false) => {
    isLoadingChapter.value = true;
    try {
      const resolved = await resolveVerseLookup(result);
      if (!resolved) return;
      options.onSelectLookup?.(resolved.lookup, resolved.verseIndex);
      if (projectImmediately) options.onProjectLookup?.(resolved.lookup, resolved.verseIndex);
    } finally {
      isLoadingChapter.value = false;
    }
  };

  const handlePickBookChip = (book: BibleBookSummary) => {
    selectedBook.value = book;
    preferredBookNumber.value = book.number;
    if (suggestQuery.data?.parsedChapter) {
      selectedChapter.value = suggestQuery.data.parsedChapter;
      return;
    }
    selectedChapter.value = null;
    searchQuery.value = `${book.abbrev} `;
  };

  const resolvedRangeLookup =
    suggestQuery.data?.parsedVerseEnd !== undefined ? (suggestQuery.data.resolvedLookup ?? null) : null;

  return {
    searchQuery: searchQuery.value,
    setSearchQuery: (value: string) => {
      searchQuery.value = value;
      preferredBookNumber.value = undefined;
    },
    selectedVersion: selectedVersion.value,
    setSelectedVersion: (version: string) => {
      selectedVersion.value = version;
    },
    versions: versionsQuery.data ?? [],
    testamentFilter: testamentFilter.value,
    setTestamentFilter: (next: TestamentFilter) => {
      testamentFilter.value = next;
    },
    selectedBook: selectedBook.value,
    selectedChapter: selectedChapter.value,
    isLoadingChapter: isLoadingChapter.value,
    isLoadingBooks: booksQuery.isPending,
    isLoadingSuggest: suggestQuery.isFetching,
    filteredBooks,
    suggestedBooks: suggestQuery.data?.books ?? [],
    suggestedVerses: suggestQuery.data?.verses ?? [],
    isAmbiguousBook: Boolean(suggestQuery.data?.isAmbiguousBook),
    preferredBookNumber: preferredBookNumber.value ?? suggestQuery.data?.selectedBookNumber,
    resolvedRangeLookup,
    openChapter,
    handleSelectVerse,
    handlePickBookChip,
    selectBook: (book: BibleBookSummary) => {
      selectedBook.value = book;
      selectedChapter.value = null;
    },
    clearBrowseSelection: () => {
      selectedBook.value = null;
      selectedChapter.value = null;
    },
  };
}
