/**
 * @module slices/bible/contracts/verse-parser
 * @description Micro-parser sintático Unicode e determinístico para referências bíblicas em português (compartilhado por daemon e UI).
 *
 * ## Responsabilidades:
 * - Analisar referências completas, intervalos ("Jó 3:1-10", "1o Cor 13 4 a 8", "Jo 3,16-18") e capítulos ("Jó 3").
 * - Aceitar referências sem espaço ("joao3:16", "1co13:4-8"), numerais romanos ("II Reis 2:1"), travessões ("3:1–10")
 *   e nomes compostos ("Atos dos Apóstolos 2:1").
 * - Resolver livros de capítulo único sem capítulo explícito ("Judas 24" → "Judas 1:24").
 * - Preservar acentos na desambiguação ("Jó" vs "jo" → João/Jó) usando o catálogo canônico dos 66 livros.
 */

import type { AmbiguousBookCandidate, ParsedVerseRef } from './bible-contracts';
import {
  findCanonicalBookByNumber,
  resolveBookCandidates,
  SINGLE_CHAPTER_BOOK_NUMBERS,
  type CanonicalBookEntry,
} from './bible-books-catalog';

const BOOK_PATTERN = String.raw`([1-3]?\s?\p{L}+(?:\s+\p{L}+){0,2})`;
const RANGE_SEPARATOR = String.raw`\s*(?:-|a|ate|até)\s*`;
const OPTIONAL_RANGE = String.raw`(?:${RANGE_SEPARATOR}(\d+))?`;

const EXPLICIT_VERSE_REGEX = new RegExp(String.raw`^${BOOK_PATTERN}\s*(\d+)\s*[:.,]\s*(\d+)${OPTIONAL_RANGE}$`, 'iu');
const SPACED_VERSE_REGEX = new RegExp(String.raw`^${BOOK_PATTERN}\s+(\d+)\s+(\d+)${OPTIONAL_RANGE}$`, 'iu');
const SINGLE_CHAPTER_RANGE_REGEX = new RegExp(String.raw`^${BOOK_PATTERN}\s*(\d+)${RANGE_SEPARATOR}(\d+)$`, 'iu');
const BOOK_AND_NUMBER_REGEX = new RegExp(String.raw`^${BOOK_PATTERN}\s*(\d+)$`, 'iu');

interface RawReferenceMatch {
  rawBook: string;
  rawChapter: string;
  rawVerseStart: string;
  rawVerseEnd?: string;
  requiresSingleChapterBook: boolean;
}

interface ResolvedBook {
  book: CanonicalBookEntry;
  isAmbiguous: boolean;
  ambiguousBooks?: AmbiguousBookCandidate[];
}

function preNormalizeInput(rawInput: string): string {
  return rawInput
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[–—]/g, '-')
    .replace(/^iii\s+/iu, '3 ')
    .replace(/^ii\s+/iu, '2 ')
    .replace(/^i\s+(?=\p{L})/iu, '1 ')
    .replace(/^([1-3])\s*[ºªo]\s+/iu, '$1 ')
    .replace(/^([1-3])\.\s*(?=\p{L})/iu, '$1 ')
    .replace(/^([1-3]?\s?\p{L}+)\.\s*/iu, '$1 ');
}

function matchVerseShape(cleanInput: string): RawReferenceMatch | null {
  const fullMatch = cleanInput.match(EXPLICIT_VERSE_REGEX) ?? cleanInput.match(SPACED_VERSE_REGEX);
  if (fullMatch) {
    const [, rawBook, rawChapter, rawVerseStart, rawVerseEnd] = fullMatch;
    if (!rawBook || !rawChapter || !rawVerseStart) return null;
    return { rawBook, rawChapter, rawVerseStart, rawVerseEnd, requiresSingleChapterBook: false };
  }

  const shortRange = cleanInput.match(SINGLE_CHAPTER_RANGE_REGEX);
  if (shortRange) {
    const [, rawBook, rawVerseStart, rawVerseEnd] = shortRange;
    if (!rawBook || !rawVerseStart) return null;
    return { rawBook, rawChapter: '1', rawVerseStart, rawVerseEnd, requiresSingleChapterBook: true };
  }

  const shortVerse = cleanInput.match(BOOK_AND_NUMBER_REGEX);
  const [, rawBook, rawNumber] = shortVerse ?? [];
  if (!rawBook || !rawNumber || Number.parseInt(rawNumber, 10) <= 1) return null;
  return { rawBook, rawChapter: '1', rawVerseStart: rawNumber, requiresSingleChapterBook: true };
}

function resolveTargetBook(rawBook: string, preferredBookNumber?: number): ResolvedBook | null {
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
  return { chapter, verseStart, verseEnd: verseEnd === verseStart ? undefined : verseEnd };
}

/**
 * Micro-parser léxico Unicode de referências bíblicas com versículo único ou intervalo.
 * Suporta "Jó 3:1", "jo 3 16", "joao3:16", "jo 3,16-18", "1 Coríntios 13:4-8", "I Co 13:4–8", "Judas 24".
 *
 * @param input - String de entrada informal informada pelo usuário.
 * @param preferredBookNumber - Número canônico opcional para desambiguar explicitamente o livro.
 * @returns Objeto estruturado com referência normalizada ou null se não corresponder.
 */
export function parseVerseReference(input: string, preferredBookNumber?: number): ParsedVerseRef | null {
  const shape = matchVerseShape(preNormalizeInput(input));
  if (!shape) return null;

  const resolvedBook = resolveTargetBook(shape.rawBook, preferredBookNumber);
  const bounds = parsePositiveVerseBounds(shape.rawChapter, shape.rawVerseStart, shape.rawVerseEnd);
  if (!resolvedBook || !bounds) return null;
  if (shape.requiresSingleChapterBook && !SINGLE_CHAPTER_BOOK_NUMBERS.has(resolvedBook.book.number)) return null;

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
 * Analisa tanto referências completas com versículo/intervalo quanto referências apenas de capítulo (ex: "Jó 3", "joao3").
 *
 * @param input - String digitada pelo operador.
 * @param preferredBookNumber - Número canônico opcional para desambiguar explicitamente o livro.
 * @returns Estrutura normalizada (marcada com `isChapterOnly` quando não há versículo) ou null.
 */
export function parseChapterOrVerseReference(input: string, preferredBookNumber?: number): ParsedVerseRef | null {
  const verseRef = parseVerseReference(input, preferredBookNumber);
  if (verseRef) return verseRef;

  const matchResult = preNormalizeInput(input).match(BOOK_AND_NUMBER_REGEX);
  const [, rawBook, rawChapter] = matchResult ?? [];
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
