/**
 * @module slices/bible/ui/hooks/bible-studio-helpers
 * @description Utilitários puros de filtro de testamento, resolução de versículo ao vivo e inicialização do `BibleStudioModal`.
 */

import type { ScreenState } from '@cordis/core';
import type { BibleBookSummary, BibleLookupResponse } from '../../contracts/bible-contracts';
import type { OpenChapterOptions } from './bible-studio-actions';

/** Filtro de testamento da grade de livros do navegador 3 cliques. */
/** Definição de categoria literária para agrupamento dos 66 livros bíblicos. */
interface BookCategoryDef {
  label: string;
  testament: 'AT' | 'NT';
  minBook: number;
  maxBook: number;
}

/** Categorias literárias canônicas (AT e NT) reutilizáveis entre desktop e mobile. */
export const BIBLE_BOOK_CATEGORIES: readonly BookCategoryDef[] = [
  { label: 'Pentateuco', testament: 'AT', minBook: 1, maxBook: 5 },
  { label: 'Históricos', testament: 'AT', minBook: 6, maxBook: 17 },
  { label: 'Poéticos', testament: 'AT', minBook: 18, maxBook: 22 },
  { label: 'Profetas Maiores', testament: 'AT', minBook: 23, maxBook: 27 },
  { label: 'Profetas Menores', testament: 'AT', minBook: 28, maxBook: 39 },
  { label: 'Evangelhos', testament: 'NT', minBook: 40, maxBook: 43 },
  { label: 'Histórico', testament: 'NT', minBook: 44, maxBook: 44 },
  { label: 'Cartas de Paulo', testament: 'NT', minBook: 45, maxBook: 57 },
  { label: 'Cartas Gerais', testament: 'NT', minBook: 58, maxBook: 65 },
  { label: 'Profético', testament: 'NT', minBook: 66, maxBook: 66 },
];

/** Filtro de testamento exibido no navegador bíblico. */
export type BibleTestamentFilter = 'ALL' | 'AT' | 'NT';

/** Modo de exibição dos 66 livros (siglas compactas 6×11 ou nomes completos). */
export type BibleBookDisplayMode = 'ABBREV' | 'NAME';

const OLD_TESTAMENT_CODES: ReadonlySet<string> = new Set(['AT', 'OT']);
const NEW_TESTAMENT_CODES: ReadonlySet<string> = new Set(['NT']);
const DEFAULT_BOOK_NUMBER = 43;
const DEFAULT_CHAPTER = 3;

/**
 * Filtra livros bíblicos por testamento (`ALL`, `AT`, `NT`).
 *
 * @param books - Lista completa de livros instalados.
 * @param filter - Filtro de testamento selecionado.
 * @returns Livros compatíveis com o filtro.
 */
export function filterBooksByTestament(
  books: readonly BibleBookSummary[],
  filter: BibleTestamentFilter,
): BibleBookSummary[] {
  if (filter === 'ALL') return [...books];
  return books.filter(book => {
    const upper = book.testament.toUpperCase();
    if (filter === 'AT') return OLD_TESTAMENT_CODES.has(upper) || upper.includes('ANTIGO');
    return NEW_TESTAMENT_CODES.has(upper) || upper.includes('NOVO');
  });
}

/**
 * Identifica qual versículo do capítulo aberto está atualmente projetado ao vivo.
 *
 * @param state - Estado atual da FSM de projeção.
 * @param currentLookup - Capítulo atualmente exibido no modal.
 * @returns Número do versículo ao vivo ou null se outro capítulo/modo estiver ativo.
 */
export function resolveLiveVerseNumber(state: ScreenState, currentLookup: BibleLookupResponse | null): number | null {
  if (state.mode !== 'BIBLE' || !currentLookup) return null;
  const activeRef = state.foreground.reference ?? '';
  const activeTitle = state.foreground.title ?? '';
  const expectedPrefix = `${currentLookup.book} ${currentLookup.chapter}:`;
  if (!activeTitle.startsWith(expectedPrefix) && !activeRef.startsWith(expectedPrefix)) return null;
  const verseMatch = activeRef.match(/\(v\.(\d+)\)/);
  if (verseMatch?.[1]) return Number.parseInt(verseMatch[1], 10);
  const currentSlide = currentLookup.verses[state.foreground.slideIndex];
  return currentSlide?.verse ?? null;
}

/**
 * Determina o livro, capítulo e opções iniciais ao abrir o `BibleStudioModal`.
 *
 * @param allBooks - Lista de livros instalados.
 * @param initialLookup - Passagem previamente selecionada no Workspace (se houver).
 * @param initialDualVersion - Segunda versão ativa.
 * @returns Alvo de abertura ou null se não houver livros instalados.
 */
export function resolveInitialStudioTarget(
  allBooks: readonly BibleBookSummary[],
  initialLookup: BibleLookupResponse | null,
  initialDualVersion: string | null,
): { bookNumber: number; chapter: number; opts?: OpenChapterOptions } | null {
  if (initialLookup) {
    const matched = allBooks.find(book => book.name.toLowerCase() === initialLookup.book.toLowerCase());
    if (matched) {
      const hasSubRange = initialLookup.verseEnd !== undefined || initialLookup.verseStart > 1;
      return {
        bookNumber: matched.number,
        chapter: initialLookup.chapter,
        opts: {
          focusVerse: hasSubRange ? initialLookup.verseStart : undefined,
          rangeEnd: hasSubRange ? (initialLookup.verseEnd ?? initialLookup.verseStart) : undefined,
          version: initialLookup.version,
          dual: initialDualVersion,
        },
      };
    }
  }
  const fallback = allBooks.find(book => book.number === DEFAULT_BOOK_NUMBER) ?? allBooks[0];
  if (!fallback) return null;
  return {
    bookNumber: fallback.number,
    chapter: fallback.number === DEFAULT_BOOK_NUMBER ? DEFAULT_CHAPTER : 1,
  };
}
