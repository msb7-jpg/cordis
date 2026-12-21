/**
 * @module slices/bible/daemon/verse-parser
 * @description Micro-parser sintático Unicode e determinístico para referências bíblicas em português.
 *
 * ## Responsabilidades:
 * - Analisar referências completas, intervalos ("Jó 3:1-10", "1o Cor 13 4 a 8", "Jo 3,16-18") e capítulos ("Jó 3").
 * - Preservar acentos na desambiguação ("Jó" vs "jo" → João/Jó) usando o catálogo canônico dos 66 livros.
 * - Fornecer helper de detecção rápida para roteamento no console do operador e Spotlight.
 */

import type { AmbiguousBookCandidate, ParsedVerseRef } from '../contracts/bible-contracts';
import { findCanonicalBookByNumber, resolveBookCandidates, type CanonicalBookEntry } from './bible-books-catalog';

const VERSE_REF_REGEX = /^([1-3]?\s?[\p{L}]+)\.?\s+(\d+)\s*[:.,\s]+\s*(\d+)(?:\s*(?:-|a|ate|até)\s*(\d+))?$/iu;
const CHAPTER_REF_REGEX = /^([1-3]?\s?[\p{L}]+)\.?\s+(\d+)$/iu;

function preNormalizeInput(rawInput: string): string {
  return rawInput
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/^([1-3])\s*[ºªo]\s+/iu, '$1 ')
    .replace(/^([1-3]?[\p{L}]+)\.\s*/iu, '$1 ');
}

function resolveTargetBook(
  rawBook: string,
  preferredBookNumber?: number,
): { book: CanonicalBookEntry; isAmbiguous: boolean; ambiguousBooks?: AmbiguousBookCandidate[] } | null {
  if (preferredBookNumber !== undefined) {
    const preferred = findCanonicalBookByNumber(preferredBookNumber);
    if (preferred) {
      return { book: preferred, isAmbiguous: false };
    }
  }

  const resolved = resolveBookCandidates(rawBook);
  const firstBook = resolved.books[0];
  if (!firstBook) return null;

  return {
    book: firstBook,
    isAmbiguous: resolved.isAmbiguous,
    ambiguousBooks: resolved.isAmbiguous
      ? resolved.books.map(entry => ({
          number: entry.number,
          name: entry.name,
          abbreviation: entry.abbreviation,
        }))
      : undefined,
  };
}

function parsePositiveVerseBounds(
  rawChapter: string,
  rawVerseStart: string,
  rawVerseEnd: string | undefined,
): { chapter: number; verseStart: number; verseEnd?: number } | null {
  const chapter = Number.parseInt(rawChapter, 10);
  const verseStart = Number.parseInt(rawVerseStart, 10);
  const verseEnd = rawVerseEnd ? Number.parseInt(rawVerseEnd, 10) : undefined;
  if (!Number.isFinite(chapter) || !Number.isFinite(verseStart) || chapter <= 0 || verseStart <= 0) return null;
  if (verseEnd !== undefined && (!Number.isFinite(verseEnd) || verseEnd < verseStart)) return null;
  return { chapter, verseStart, verseEnd };
}

/**
 * Micro-parser léxico Unicode de referências bíblicas com versículo único ou intervalo.
 * Suporta "Jó 3:1", "jo 3 16", "jo 3,16-18", "1 Coríntios 13:4-8", "1o Cor 13 4 a 8", "sal 23:1-6".
 *
 * @param input - String de entrada informal informada pelo usuário.
 * @param preferredBookNumber - Número canônico opcional para desambiguar explicitamente o livro.
 * @returns Objeto estruturado com referência normalizada ou null se não corresponder.
 */
export function parseVerseReference(input: string, preferredBookNumber?: number): ParsedVerseRef | null {
  const matchResult = preNormalizeInput(input).match(VERSE_REF_REGEX);
  const [, rawBook, rawChapter, rawVerseStart, rawVerseEnd] = matchResult ?? [];
  if (!rawBook || !rawChapter || !rawVerseStart) return null;

  const resolvedBook = resolveTargetBook(rawBook, preferredBookNumber);
  const bounds = parsePositiveVerseBounds(rawChapter, rawVerseStart, rawVerseEnd);
  if (!resolvedBook || !bounds) return null;

  const suffix = bounds.verseEnd !== undefined ? `-${bounds.verseEnd}` : '';
  return {
    raw: input,
    normalized: `${resolvedBook.book.name} ${bounds.chapter}:${bounds.verseStart}${suffix}`,
    book: resolvedBook.book.name,
    bookNumber: resolvedBook.book.number,
    chapter: bounds.chapter,
    verseStart: bounds.verseStart,
    verseEnd: bounds.verseEnd,
    isAmbiguous: resolvedBook.isAmbiguous || undefined,
    ambiguousBooks: resolvedBook.ambiguousBooks,
  };
}

/**
 * Analisa tanto referências completas com versículo/intervalo quanto referências apenas de capítulo (ex: "Jó 3", "Salmos 23").
 *
 * @param input - String digitada pelo operador.
 * @param preferredBookNumber - Número canônico opcional para desambiguar explicitamente o livro.
 * @returns Estrutura normalizada (marcada com `isChapterOnly` quando não há versículo) ou null.
 */
export function parseChapterOrVerseReference(input: string, preferredBookNumber?: number): ParsedVerseRef | null {
  const verseRef = parseVerseReference(input, preferredBookNumber);
  if (verseRef) return verseRef;

  const cleanInput = preNormalizeInput(input);
  const matchResult = cleanInput.match(CHAPTER_REF_REGEX);
  if (!matchResult) return null;

  const [, rawBook, rawChapter] = matchResult;
  if (!rawBook || !rawChapter) return null;

  const resolvedBook = resolveTargetBook(rawBook, preferredBookNumber);
  if (!resolvedBook) return null;

  const chapter = Number.parseInt(rawChapter, 10);
  if (!Number.isFinite(chapter) || chapter <= 0) return null;

  return {
    raw: input,
    normalized: `${resolvedBook.book.name} ${chapter}`,
    book: resolvedBook.book.name,
    bookNumber: resolvedBook.book.number,
    chapter,
    verseStart: 1,
    isChapterOnly: true,
    isAmbiguous: resolvedBook.isAmbiguous || undefined,
    ambiguousBooks: resolvedBook.ambiguousBooks,
  };
}

/**
 * Verifica rapidamente se uma string de entrada aparenta ser uma referência bíblica completa.
 *
 * @param input - String de busca inserida no console.
 * @returns Booleano indicando se é uma referência bíblica válida.
 */
export function isBibleReference(input: string): boolean {
  return parseVerseReference(input) !== null;
}
