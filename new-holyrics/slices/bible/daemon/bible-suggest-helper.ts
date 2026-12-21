/**
 * @module slices/bible/daemon/bible-suggest-helper
 * @description Utilitários puros para normalização de texto, correspondência de livros e parsing parcial de referências bíblicas.
 */

import type {
  BibleBookSummary,
  BibleLookupResponse,
  BibleSearchResult,
  BibleSuggestResponse,
  BibleVerse,
} from '../contracts/bible-contracts';
import { parseVerseReference } from './verse-parser';

/**
 * Resultado parcial do parser de capítulo e prefixo opcional de versículo.
 */
interface PartialChapterRef {
  bookToken: string;
  chapter: number;
  versePrefix?: string;
}

/**
 * Normaliza uma string removendo acentos, espaços extras e caracteres especiais para comparação fuzzy simples.
 *
 * @param rawText - Texto de entrada do usuário.
 * @returns Chave normalizada em minúsculas sem acentos.
 */
function normalizeBibleQuery(rawText: string): string {
  return rawText
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Filtra livros bíblicos cujo nome ou abreviação correspondem ao prefixo ou substring digitado.
 *
 * @param books - Lista completa de livros instalados.
 * @param rawQuery - Texto parcial digitado (ex: "jo", "1co", "sal").
 * @param limit - Quantidade máxima de sugestões.
 * @returns Livros compatíveis ordenados por relevância (prefixo antes de substring).
 */
function matchBookSummaries(books: BibleBookSummary[], rawQuery: string, limit = 8): BibleBookSummary[] {
  const clean = normalizeBibleQuery(rawQuery).replace(/\s+/g, '');
  if (!clean) return [];

  const exactOrPrefix: BibleBookSummary[] = [];
  const contains: BibleBookSummary[] = [];

  for (const book of books) {
    const normName = normalizeBibleQuery(book.name).replace(/\s+/g, '');
    const normAbbrev = normalizeBibleQuery(book.abbrev).replace(/\s+/g, '');
    if (normAbbrev.startsWith(clean) || normName.startsWith(clean)) {
      exactOrPrefix.push(book);
    } else if (normName.includes(clean)) {
      contains.push(book);
    }
  }

  return [...exactOrPrefix, ...contains].slice(0, limit);
}

/**
 * Interpreta referências incompletas como "jo 3" ou "jo 3 1" para retornar versículos compatíveis antes da digitação completa.
 *
 * @param rawQuery - String informada na busca.
 * @returns Estrutura parcial de livro/capítulo/prefixo ou null se não corresponder.
 */
function parsePartialChapterRef(rawQuery: string): PartialChapterRef | null {
  const clean = normalizeBibleQuery(rawQuery).replace(/\s+/g, ' ');
  const match = clean.match(/^([1-3]?\s?[a-z]+)\s+(\d+)(?:[:\s]+(\d+))?$/);
  if (!match) return null;

  const [, rawBook, rawChapter, rawVersePrefix] = match;
  if (!rawBook || !rawChapter) return null;
  const chapter = Number.parseInt(rawChapter, 10);
  if (!Number.isFinite(chapter) || chapter <= 0) return null;

  return {
    bookToken: rawBook.replace(/\s+/g, ''),
    chapter,
    versePrefix: rawVersePrefix,
  };
}

/**
 * Dependências mínimas de leitura para montar sugestões bíblicas progressivas.
 */
interface BibleSuggestDeps {
  listBooks: (versionId: string) => BibleBookSummary[];
  lookupReference: (reference: NonNullable<ReturnType<typeof parseVerseReference>>, versionId: string) => BibleVerse[];
  getChapterVerses: (bookNumber: number, chapter: number, versionId: string) => BibleVerse[];
  search: (searchTerm: string, options: { versionId: string; limit: number }) => BibleSearchResult[];
}

/**
 * Resolve sugestões progressivas (referência completa, capítulo/prefixo parcial, livro ou palavra-chave FTS5).
 *
 * @param rawQuery - Texto digitado pelo usuário.
 * @param versionId - Tradução bíblica.
 * @param limit - Máximo de versículos.
 * @param deps - Funções de leitura do repositório bíblico.
 * @returns Resposta estruturada para desktop e mobile.
 */
export function buildBibleSuggestions(
  rawQuery: string,
  versionId: string,
  limit: number,
  deps: BibleSuggestDeps,
): BibleSuggestResponse {
  const version = versionId.toUpperCase();
  const query = rawQuery.trim();
  if (!query) return { query: '', version, books: [], verses: [] };

  const allBooks = deps.listBooks(version);
  const parsedRef = parseVerseReference(query);
  if (parsedRef) {
    const refVerses = deps.lookupReference(parsedRef, version);
    const resolvedLookup: BibleLookupResponse = {
      reference: parsedRef.normalized,
      book: parsedRef.book,
      chapter: parsedRef.chapter,
      verseStart: parsedRef.verseStart,
      verseEnd: parsedRef.verseEnd,
      version,
      verses: refVerses,
    };
    const verses =
      parsedRef.verseEnd === undefined && parsedRef.bookNumber !== undefined
        ? filterChapterVersesByPrefix(
            deps.getChapterVerses(parsedRef.bookNumber, parsedRef.chapter, version),
            String(parsedRef.verseStart),
            limit,
          )
        : filterChapterVersesByPrefix(refVerses, undefined, limit);
    return {
      query,
      version,
      books: matchBookSummaries(allBooks, parsedRef.book, 4),
      verses,
      resolvedLookup,
    };
  }

  const partial = parsePartialChapterRef(query);
  if (partial) {
    const matchedBooks = matchBookSummaries(allBooks, partial.bookToken, 4);
    const firstBook = matchedBooks[0];
    if (firstBook) {
      const chapterVerses = deps.getChapterVerses(firstBook.number, partial.chapter, version);
      return {
        query,
        version,
        books: matchedBooks,
        verses: filterChapterVersesByPrefix(chapterVerses, partial.versePrefix, limit),
      };
    }
  }

  const books = matchBookSummaries(allBooks, query, 8);
  const verses = query.length >= 2 ? deps.search(query, { versionId: version, limit }) : [];
  return { query, version, books, verses };
}

/**
 * Filtra versículos de um capítulo quando o usuário digitou apenas parte do número do versículo (ex: "1" → 1, 10..19).
 *
 * @param chapterVerses - Todos os versículos do capítulo selecionado.
 * @param versePrefix - Prefixo numérico opcional.
 * @param limit - Máximo de resultados retornados.
 * @returns Lista de versículos formatados como `BibleSearchResult`.
 */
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

  return matched.slice(0, limit).map(item => ({
    id: item.id,
    bibleId: item.bibleId,
    reference: `${item.bookName} ${item.chapter}:${item.verse}`,
    bookName: item.bookName,
    chapter: item.chapter,
    verse: item.verse,
    text: item.text,
  }));
}
