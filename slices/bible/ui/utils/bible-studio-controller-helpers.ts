/**
 * @module slices/bible/ui/hooks/bible-studio-controller-helpers
 * @description Helpers puros e fábricas de handlers para `useBibleStudioController`.
 */

import type { Signal } from '@preact/signals-react';
import type { BibleBookSummary, BibleLookupResponse, BibleSuggestResponse } from '../../contracts/bible-contracts';
import { bibleService } from '../services/bible-service';
import type { OpenChapterOptions } from './bible-studio-actions';
import type { useVerseRangeSelection } from '../hooks/useVerseRangeSelection';
import { buildRangeLookup, clampVerseNumber, formatVerseSelectionReference } from './verse-range-helpers';

function applyChapterRangeSelection(
  range: ReturnType<typeof useVerseRangeSelection>,
  totalVerses: number,
  opts?: OpenChapterOptions,
): void {
  if (opts?.focusVerse !== undefined && opts.rangeEnd !== undefined) {
    range.setRange(opts.focusVerse, opts.rangeEnd, totalVerses);
  } else if (opts?.focusVerse !== undefined) {
    range.selectSingle(clampVerseNumber(opts.focusVerse, totalVerses));
  } else {
    range.clearRange();
  }
}

function projectOpenedSelection(
  lookup: BibleLookupResponse,
  opts: OpenChapterOptions,
  onSelectWorkspaceLookup: (lookup: BibleLookupResponse, focusVerseIndex?: number) => void,
  onProjectLookup: (lookup: BibleLookupResponse, verseIndex: number) => void,
): void {
  const { focusVerse, rangeEnd } = opts;
  if (focusVerse !== undefined && rangeEnd !== undefined && rangeEnd > focusVerse) {
    const sliced = buildRangeLookup(lookup, { start: focusVerse, end: rangeEnd });
    onSelectWorkspaceLookup(sliced, 0);
    onProjectLookup(sliced, 0);
    return;
  }
  const maxVerse = lookup.verses[lookup.verses.length - 1]?.verse ?? lookup.verses.length;
  const targetVerse = clampVerseNumber(focusVerse ?? 1, maxVerse);
  const verseIndex = Math.max(
    0,
    lookup.verses.findIndex(item => item.verse === targetVerse),
  );
  onSelectWorkspaceLookup(lookup, verseIndex);
  onProjectLookup(lookup, verseIndex);
}

/** Parâmetros para criação do handler assíncrono de abertura de capítulo. */
interface OpenChapterHandlerParams {
  isLoadingChapter: Signal<boolean>;
  currentLookup: Signal<BibleLookupResponse | null>;
  selectedVersion: Signal<string>;
  dualVersion: Signal<string | null>;
  range: ReturnType<typeof useVerseRangeSelection>;
  onSelectWorkspaceLookup: (lookup: BibleLookupResponse, focusVerseIndex?: number) => void;
  onProjectLookup: (lookup: BibleLookupResponse, verseIndex: number) => void;
}

/**
 * Cria o handler assíncrono de abertura de capítulo com suporte a seleção de intervalo e projeção.
 *
 * @param params - Sinais e callbacks do controlador do BibleStudioModal.
 * @returns Função `openChapter`.
 */
export function createOpenChapterHandler(params: OpenChapterHandlerParams) {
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
      if (opts?.projectSelection) {
        projectOpenedSelection(lookup, opts, params.onSelectWorkspaceLookup, params.onProjectLookup);
      } else if (opts?.projectIndex !== undefined) {
        params.onProjectLookup(lookup, opts.projectIndex);
      }
    } finally {
      params.isLoadingChapter.value = false;
    }
  };
}

/**
 * Cria o setter de versão principal garantindo limpeza da versão dual quando idêntica.
 *
 * @param selectedVersion - Sinal da versão principal.
 * @param dualVersion - Sinal da versão dual.
 * @param onChangeDualVersion - Callback externo para sincronizar versão dual.
 * @returns Setter tipado de versão.
 */
export function createVersionSetter(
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

/**
 * Deriva metadados do capítulo ativo e rótulo de referência do intervalo selecionado.
 *
 * @param lookup - Passagem carregada atualmente.
 * @param allBooks - Lista de livros bíblicos instalados.
 * @param range - Estado de seleção de intervalo.
 * @returns Livro, capítulo, total de versículos e rótulo formatado.
 */
export function resolveLookupMeta(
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

/**
 * Deriva os campos exibidos na visão de sugestões e desambiguação.
 *
 * @param searchQuery - Texto digitado pelo operador.
 * @param preferredBookNumber - Livro escolhido explicitamente nos chips.
 * @param suggestData - Resposta da consulta de sugestões.
 * @returns Campos derivados para a interface.
 */
export function resolveSuggestViewFields(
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
