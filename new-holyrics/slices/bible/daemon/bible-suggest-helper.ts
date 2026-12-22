/**
 * @module slices/bible/daemon/bible-suggest-helper
 * @description Utilitários puros para sugestões progressivas, desambiguação de livros e parsing de intervalos bíblicos.
 */

import type {
  AmbiguousBookCandidate,
  BibleBookSummary,
  BibleLookupResponse,
  BibleSearchResult,
  BibleSuggestResponse,
  BibleVerse,
  ParsedVerseRef,
} from '../contracts/bible-contracts';
import { resolveBookCandidates } from '../contracts/bible-books-catalog';
import { parseChapterOrVerseReference, parseVerseReference } from '../contracts/verse-parser';

/**
 * Dependências mínimas de leitura para montar sugestões bíblicas progressivas.
 */
interface BibleSuggestDeps {
  listBooks: (versionId: string) => BibleBookSummary[];
  lookupReference: (reference: ParsedVerseRef, versionId: string) => BibleVerse[];
  getChapterVerses: (bookNumber: number, chapter: number, versionId: string) => BibleVerse[];
  search: (searchTerm: string, options: { versionId: string; limit: number }) => BibleSearchResult[];
}

function mapCanonicalToSummaries(
  allBooks: BibleBookSummary[],
  candidates: readonly Pick<AmbiguousBookCandidate, 'number'>[],
  limit = 8,
): BibleBookSummary[] {
  const byNumber = new Map<number, BibleBookSummary>(allBooks.map(book => [book.number, book]));
  const result: BibleBookSummary[] = [];
  for (const candidate of candidates) {
    const found = byNumber.get(candidate.number);
    if (found) result.push(found);
    if (result.length >= limit) break;
  }
  return result;
}

function buildVerseResultsFromVerses(verses: BibleVerse[], limit: number): BibleSearchResult[] {
  return verses.slice(0, limit).map(item => ({
    id: item.id,
    bibleId: item.bibleId,
    reference: `${item.bookName} ${item.chapter}:${item.verse}`,
    bookName: item.bookName,
    chapter: item.chapter,
    verse: item.verse,
    text: item.text,
  }));
}

function filterChapterVersesByPrefix(
  chapterVerses: BibleVerse[],
  versePrefix: string | undefined,
  limit: number,
): BibleSearchResult[] {
  const matched = versePrefix
    ? chapterVerses
        .filter(item => String(item.verse).startsWith(versePrefix))
        .sort((left, right) => {
          const leftExact = String(left.verse) === versePrefix ? 0 : 1;
          const rightExact = String(right.verse) === versePrefix ? 0 : 1;
          return leftExact !== rightExact ? leftExact - rightExact : left.verse - right.verse;
        })
    : chapterVerses;
  return buildVerseResultsFromVerses(matched, limit);
}

function resolveCandidateSummariesForRef(
  allBooks: BibleBookSummary[],
  parsedRef: ParsedVerseRef,
  limit = 8,
): BibleBookSummary[] {
  if (parsedRef.ambiguousBooks && parsedRef.ambiguousBooks.length > 0) {
    return mapCanonicalToSummaries(allBooks, parsedRef.ambiguousBooks, limit);
  }
  if (parsedRef.bookNumber !== undefined) {
    return mapCanonicalToSummaries(allBooks, [{ number: parsedRef.bookNumber }], limit);
  }
  return [];
}

function buildChapterLookup(chapterVerses: BibleVerse[], version: string): BibleLookupResponse | undefined {
  const firstVerse = chapterVerses[0];
  const lastVerse = chapterVerses[chapterVerses.length - 1];
  if (!firstVerse || !lastVerse) return undefined;
  return {
    reference: `${firstVerse.bookName} ${firstVerse.chapter}:${firstVerse.verse}-${lastVerse.verse}`,
    book: firstVerse.bookName,
    chapter: firstVerse.chapter,
    verseStart: firstVerse.verse,
    verseEnd: lastVerse.verse,
    version,
    verses: chapterVerses,
  };
}

/**
 * Resolve sugestões progressivas (referência/intervalo completo, capítulo, prefixo de livro ou FTS5).
 *
 * @param rawQuery - Texto digitado pelo usuário.
 * @param versionId - Tradução bíblica.
 * @param limit - Máximo de versículos.
 * @param deps - Funções de leitura do repositório bíblico.
 * @param preferredBookNumber - Número canônico opcional escolhido explicitamente na desambiguação.
 * @returns Resposta estruturada com livros, versículos, flag de ambiguidade e referência resolvida.
 */
export function buildBibleSuggestions(
  rawQuery: string,
  versionId: string,
  limit: number,
  deps: BibleSuggestDeps,
  preferredBookNumber?: number,
): BibleSuggestResponse {
  const version = versionId.toUpperCase();
  const query = rawQuery.trim();
  if (!query) return { query: '', version, books: [], verses: [] };

  const allBooks = deps.listBooks(version);

  // Caso A: referência completa com versículo ou intervalo (ex: "Jó 3:1", "jo 3 16", "sal 23:1-6").
  const parsedVerse = parseVerseReference(query, preferredBookNumber);
  if (parsedVerse) {
    const refVerses = deps.lookupReference(parsedVerse, version);
    const resolvedLookup: BibleLookupResponse = {
      reference: parsedVerse.normalized,
      book: parsedVerse.book,
      chapter: parsedVerse.chapter,
      verseStart: parsedVerse.verseStart,
      verseEnd: parsedVerse.verseEnd,
      version,
      verses: refVerses,
    };
    const verses =
      parsedVerse.verseEnd === undefined && parsedVerse.bookNumber !== undefined
        ? filterChapterVersesByPrefix(
            deps.getChapterVerses(parsedVerse.bookNumber, parsedVerse.chapter, version),
            String(parsedVerse.verseStart),
            limit,
          )
        : buildVerseResultsFromVerses(refVerses, limit);

    return {
      query,
      version,
      books: resolveCandidateSummariesForRef(allBooks, parsedVerse),
      verses,
      resolvedLookup,
      isAmbiguousBook: parsedVerse.isAmbiguous,
      selectedBookNumber: parsedVerse.bookNumber,
      parsedChapter: parsedVerse.chapter,
      parsedVerseStart: parsedVerse.verseStart,
      parsedVerseEnd: parsedVerse.verseEnd,
    };
  }

  // Caso B: referência apenas de capítulo (ex: "Jó 3", "jo 3", "Salmos 23").
  const parsedChapter = parseChapterOrVerseReference(query, preferredBookNumber);
  if (parsedChapter && parsedChapter.bookNumber !== undefined) {
    const chapterVerses = deps.getChapterVerses(parsedChapter.bookNumber, parsedChapter.chapter, version);
    return {
      query,
      version,
      books: resolveCandidateSummariesForRef(allBooks, parsedChapter),
      verses: buildVerseResultsFromVerses(chapterVerses, limit),
      resolvedLookup: buildChapterLookup(chapterVerses, version),
      isAmbiguousBook: parsedChapter.isAmbiguous,
      selectedBookNumber: parsedChapter.bookNumber,
      parsedChapter: parsedChapter.chapter,
    };
  }

  // Caso C: prefixo de livro e/ou busca textual FTS5.
  const bookResolution = resolveBookCandidates(query);
  const books = mapCanonicalToSummaries(allBooks, bookResolution.books, 8);
  const verses = query.length >= 2 ? deps.search(query, { versionId: version, limit }) : [];

  return {
    query,
    version,
    books,
    verses,
    isAmbiguousBook: bookResolution.isAmbiguous && books.length > 1 ? true : undefined,
    selectedBookNumber: !bookResolution.isAmbiguous && books.length === 1 ? books[0]?.number : undefined,
  };
}
