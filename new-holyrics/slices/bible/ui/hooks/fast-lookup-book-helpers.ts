/**
 * @module slices/bible/ui/hooks/fast-lookup-book-helpers
 * @description Helpers de travamento de livro e análise de referências compostas para a Busca Rápida bíblica.
 */

import type { BibleBookSummary } from '../../contracts/bible-contracts';
import { parseChapterOrVerseReference } from '../../contracts/verse-parser';
import type { FastLookupState } from './fast-lookup-machine';

/**
 * Trava o livro selecionado e avança a Busca Rápida para a etapa `CHAPTER`.
 *
 * @param state - Estado atual.
 * @param book - Livro confirmado.
 * @returns Novo estado posicionado na etapa de capítulo.
 */
export function lockFastLookupBook(state: FastLookupState, book: BibleBookSummary): FastLookupState {
  return {
    ...state,
    step: 'CHAPTER',
    input: '',
    selectedBook: book,
    candidates: [],
    candidateIndex: 0,
    chapter: null,
    verseStart: null,
    verseEnd: null,
    errorMessage: null,
  };
}

/**
 * Aplica referências completas coladas ou digitadas (`"joao 3:16"`, `"Jó 3:1-10"`).
 *
 * @param state - Estado atual.
 * @param nextInput - Texto digitado pelo operador.
 * @param allBooks - Lista de livros instalados.
 * @returns Novo estado avançado ou `null` se não for referência composta.
 */
export function applyFastLookupCompoundReference(
  state: FastLookupState,
  nextInput: string,
  allBooks: readonly BibleBookSummary[],
): FastLookupState | null {
  const parsed = parseChapterOrVerseReference(nextInput);
  const book = parsed ? allBooks.find(entry => entry.number === parsed.bookNumber) : undefined;
  if (!parsed || !book) return null;

  const locked = lockFastLookupBook(state, book);
  if (parsed.chapter > book.chaptersCount) {
    return { ...locked, input: String(parsed.chapter), errorMessage: `Capítulo inválido (1–${book.chaptersCount})` };
  }
  if (parsed.isChapterOnly) {
    return { ...locked, chapter: parsed.chapter, input: String(parsed.chapter) };
  }
  const verseEnd = parsed.verseEnd ?? null;
  return {
    ...locked,
    step: 'VERSE',
    chapter: parsed.chapter,
    verseStart: parsed.verseStart,
    verseEnd,
    input: verseEnd !== null ? `${parsed.verseStart}-${verseEnd}` : String(parsed.verseStart),
  };
}
