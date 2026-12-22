/**
 * @module slices/bible/ui/hooks/fast-lookup-machine
 * @description Máquina de estados pura de 3 passos (Livro → Capítulo → Versículo/Intervalo) inspirada no `BibleFastSearchView.java` do Holyrics.
 *
 * Usa o mesmo catálogo canônico e parser do daemon (`slices/bible/contracts`) para que aliases, ordem `João`/`Jó`
 * e referências coladas (`"joao 3:16"`, `"1 co 13:4-8"`) se comportem igual à busca principal.
 */

import { resolveBookCandidates } from '../../contracts/bible-books-catalog';
import type { BibleBookSummary, BibleVerse } from '../../contracts/bible-contracts';
import { applyFastLookupCompoundReference, lockFastLookupBook } from './fast-lookup-book-helpers';

/**
 * Etapa ativa do fluxo de Busca Rápida 3 passos.
 */
type FastLookupStep = 'BOOK' | 'CHAPTER' | 'VERSE';

/**
 * Estado imutável da máquina de Busca Rápida bíblica.
 */
export interface FastLookupState {
  step: FastLookupStep;
  input: string;
  selectedBook: BibleBookSummary | null;
  candidates: BibleBookSummary[];
  candidateIndex: number;
  chapter: number | null;
  verseStart: number | null;
  verseEnd: number | null;
  errorMessage: string | null;
}

/**
 * Estado inicial vazio da Busca Rápida.
 */
export const INITIAL_FAST_LOOKUP_STATE: FastLookupState = {
  step: 'BOOK',
  input: '',
  selectedBook: null,
  candidates: [],
  candidateIndex: 0,
  chapter: null,
  verseStart: null,
  verseEnd: null,
  errorMessage: null,
};

const MAX_CANDIDATES = 12;
const DEFAULT_VERSE_LIMIT = 176;
const LETTER_THEN_DIGIT_REGEX = /\p{L}.*\d/u;
const CHAPTER_AND_VERSE_REGEX = /^(\d+)\s*[:.,\s]\s*(\d.*)$/;

/**
 * Aplica digitação na etapa `BOOK`: trava `Jó` acentuado, mantém ambíguos (`jo`) abertos e aceita referências
 * completas coladas ou digitadas (`"joao 3:16"`, `"joao3:16"`, `"Jó 3:1-10"`), avançando direto para a etapa certa.
 *
 * @param state - Estado atual da Busca Rápida.
 * @param nextInput - Texto digitado no campo.
 * @param allBooks - Lista completa de livros instalados.
 * @returns Novo estado atualizado.
 */
export function applyFastLookupBookInput(
  state: FastLookupState,
  nextInput: string,
  allBooks: readonly BibleBookSummary[],
): FastLookupState {
  if (!nextInput.trim()) {
    return { ...INITIAL_FAST_LOOKUP_STATE };
  }

  if (LETTER_THEN_DIGIT_REGEX.test(nextInput)) {
    const compound = applyFastLookupCompoundReference(state, nextInput, allBooks);
    if (compound) return compound;
  }

  const resolution = resolveBookCandidates(nextInput);
  const installedByNumber = new Map(allBooks.map(book => [book.number, book]));
  const candidates = resolution.books
    .map(entry => installedByNumber.get(entry.number))
    .filter((book): book is BibleBookSummary => book !== undefined)
    .slice(0, MAX_CANDIDATES);

  if (candidates.length === 0) {
    return { ...state, input: nextInput, candidates: [], candidateIndex: 0, errorMessage: 'Nenhum livro encontrado' };
  }

  const [onlyCandidate] = candidates;
  if (candidates.length === 1 && onlyCandidate && !resolution.isAmbiguous) {
    return lockFastLookupBook(state, onlyCandidate);
  }

  return { ...state, input: nextInput, candidates, candidateIndex: 0, errorMessage: null };
}

/**
 * Confirma manualmente um candidato da lista de desambiguação na etapa `BOOK`.
 *
 * @param state - Estado atual.
 * @param explicitBook - Livro clicado explicitamente ou undefined para usar `candidateIndex`.
 * @returns Novo estado avançado para `CHAPTER` ou o mesmo estado se inválido.
 */
export function confirmFastLookupCandidate(state: FastLookupState, explicitBook?: BibleBookSummary): FastLookupState {
  const target = explicitBook ?? state.candidates[state.candidateIndex];
  if (!target) return state;
  return lockFastLookupBook(state, target);
}

/**
 * Avança da etapa `CHAPTER` para `VERSE` limpando o campo de digitação.
 *
 * @param state - Estado atual com capítulo válido.
 * @returns Novo estado na etapa `VERSE`.
 */
export function advanceFastLookupToVerse(state: FastLookupState): FastLookupState {
  if (state.chapter === null) return state;
  return { ...state, step: 'VERSE', input: '', verseStart: null, verseEnd: null, errorMessage: null };
}

/**
 * Valida a entrada na etapa `CHAPTER`, aceitando também capítulo+versículo colados (`"3:16"`, `"3 16"`, `"3:1-10"`).
 *
 * @param state - Estado atual (com `selectedBook` definido).
 * @param nextInput - Texto digitado pelo usuário.
 * @returns Novo estado com validação de limite `[1, chaptersCount]`.
 */
export function applyFastLookupChapterInput(state: FastLookupState, nextInput: string): FastLookupState {
  const book = state.selectedBook;
  if (!book) return state;

  const compound = nextInput.trim().match(CHAPTER_AND_VERSE_REGEX);
  const [, rawChapter, rawVerse] = compound ?? [];
  if (rawChapter && rawVerse) {
    const chapterState = applyFastLookupChapterInput(state, rawChapter);
    if (chapterState.chapter === null) return chapterState;
    return applyFastLookupVerseInput(advanceFastLookupToVerse(chapterState), rawVerse, 0);
  }

  const digits = nextInput.replace(/[^\d]/g, '');
  if (!digits) {
    return { ...state, input: '', chapter: null, errorMessage: null };
  }
  const parsed = Number.parseInt(digits, 10);
  if (parsed <= 0 || parsed > book.chaptersCount) {
    return { ...state, input: digits, chapter: null, errorMessage: `Capítulo inválido (1–${book.chaptersCount})` };
  }
  return { ...state, input: digits, chapter: parsed, errorMessage: null };
}

/**
 * Valida e aplica entrada na etapa `VERSE` aceitando versículo único (`"16"`) ou intervalo (`"1-10"`, `"1–10"`).
 *
 * @param state - Estado atual.
 * @param nextInput - Texto digitado no campo.
 * @param maxVerses - Quantidade de versículos do capítulo (0 se ainda carregando).
 * @returns Novo estado com `verseStart` e `verseEnd` validados.
 */
export function applyFastLookupVerseInput(
  state: FastLookupState,
  nextInput: string,
  maxVerses: number,
): FastLookupState {
  const cleaned = nextInput.replace(/[–—]/g, '-').replace(/[^\d-]/g, '');
  if (!cleaned) {
    return { ...state, input: '', verseStart: null, verseEnd: null, errorMessage: null };
  }
  const [, rawStart, rawEnd] = cleaned.match(/^(\d+)(?:-(\d*))?$/) ?? [];
  if (!rawStart) {
    return { ...state, input: cleaned, verseStart: null, verseEnd: null, errorMessage: 'Use "16" ou "1-10"' };
  }
  const startNum = Number.parseInt(rawStart, 10);
  const limit = maxVerses > 0 ? maxVerses : DEFAULT_VERSE_LIMIT;
  if (startNum <= 0 || startNum > limit) {
    return {
      ...state,
      input: cleaned,
      verseStart: null,
      verseEnd: null,
      errorMessage: `Versículo inválido (1–${limit})`,
    };
  }
  if (!rawEnd) {
    return { ...state, input: cleaned, verseStart: startNum, verseEnd: null, errorMessage: null };
  }
  const endNum = Number.parseInt(rawEnd, 10);
  if (endNum < startNum || endNum > limit) {
    return {
      ...state,
      input: cleaned,
      verseStart: startNum,
      verseEnd: null,
      errorMessage: `Intervalo inválido (${startNum}–${limit})`,
    };
  }
  return { ...state, input: cleaned, verseStart: startNum, verseEnd: endNum, errorMessage: null };
}

/**
 * Filtra os versículos do capítulo exibidos como prévia ao vivo na etapa `VERSE`.
 *
 * @param chapterVerses - Versículos carregados do capítulo.
 * @param state - Estado atual (usa `verseStart`/`verseEnd`).
 * @param limit - Máximo de versículos quando não há intervalo explícito.
 * @returns Intervalo completo, versículo exato seguido de prefixos, ou os primeiros versículos.
 */
export function filterFastLookupPreviewVerses(
  chapterVerses: readonly BibleVerse[],
  state: Pick<FastLookupState, 'verseStart' | 'verseEnd'>,
  limit = 6,
): BibleVerse[] {
  const { verseStart, verseEnd } = state;
  if (verseStart !== null && verseEnd !== null) {
    return chapterVerses.filter(item => item.verse >= verseStart && item.verse <= verseEnd);
  }
  if (verseStart !== null) {
    const prefix = String(verseStart);
    const exact = chapterVerses.filter(item => item.verse === verseStart);
    const prefixed = chapterVerses.filter(item => item.verse !== verseStart && String(item.verse).startsWith(prefix));
    return [...exact, ...prefixed].slice(0, limit);
  }
  return chapterVerses.slice(0, limit);
}

/**
 * Move o índice destacado nos candidatos de desambiguação da etapa `BOOK`.
 *
 * @param state - Estado atual.
 * @param delta - Deslocamento (`-1` ou `1`).
 * @returns Novo estado com `candidateIndex` atualizado.
 */
export function moveFastLookupCandidate(state: FastLookupState, delta: -1 | 1): FastLookupState {
  if (state.candidates.length === 0) return state;
  const nextIndex = (state.candidateIndex + delta + state.candidates.length) % state.candidates.length;
  return { ...state, candidateIndex: nextIndex };
}

/**
 * Retrocede uma etapa (`VERSE -> CHAPTER -> BOOK`) ao pressionar `Backspace` com campo vazio.
 *
 * @param state - Estado atual.
 * @returns Novo estado na etapa anterior.
 */
export function stepBackFastLookup(state: FastLookupState): FastLookupState {
  if (state.step === 'VERSE') {
    return {
      ...state,
      step: 'CHAPTER',
      input: state.chapter ? String(state.chapter) : '',
      verseStart: null,
      verseEnd: null,
      errorMessage: null,
    };
  }
  if (state.step === 'CHAPTER') {
    return { ...INITIAL_FAST_LOOKUP_STATE };
  }
  return state;
}
