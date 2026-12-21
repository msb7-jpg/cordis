/**
 * @module slices/bible/ui/hooks/fast-lookup-machine
 * @description Máquina de estados pura de 3 passos (Livro → Capítulo → Versículo/Intervalo) inspirada no `BibleFastSearchView.java` do Holyrics.
 */

import type { BibleBookSummary } from '../../contracts/bible-contracts';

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

function normalizeSearchKey(rawText: string): string {
  return rawText
    .trim()
    .toLowerCase()
    .replace(/^([1-3])[ºªo]\s*/u, '$1')
    .replace(/[.\s]+/g, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function getBookKeys(book: BibleBookSummary): string[] {
  const keys = [normalizeSearchKey(book.abbrev), normalizeSearchKey(book.name)];
  return keys;
}

function lockBook(state: FastLookupState, book: BibleBookSummary): FastLookupState {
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

const JOB_ACCENTED_KEY = 'jó' as const;

/**
 * Aplica digitação na etapa `BOOK`, travando imediatamente `Jó` acentuado e evitando hijack em prefixos ambíguos como `jo`.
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
  const trimmedLower = nextInput.trim().toLowerCase();
  if (!trimmedLower) {
    return { ...INITIAL_FAST_LOOKUP_STATE };
  }

  // Preserva "jó" acentuado com prioridade absoluta (como no Holyrics legado).
  if (trimmedLower === JOB_ACCENTED_KEY) {
    const jobBook = allBooks.find(book => book.name.trim().toLowerCase() === JOB_ACCENTED_KEY);
    if (jobBook) return lockBook(state, jobBook);
  }

  const normalized = normalizeSearchKey(nextInput);
  if (!normalized) {
    return { ...state, input: nextInput, candidates: [], candidateIndex: 0, errorMessage: null };
  }

  const exactMatches = allBooks.filter(book => getBookKeys(book).some(key => key === normalized));
  const prefixMatches = allBooks.filter(
    book =>
      !exactMatches.some(exact => exact.number === book.number) &&
      getBookKeys(book).some(key => key.startsWith(normalized)),
  );
  const combined = [...exactMatches, ...prefixMatches];

  if (combined.length === 0) {
    return {
      ...state,
      input: nextInput,
      candidates: [],
      candidateIndex: 0,
      errorMessage: 'Nenhum livro encontrado',
    };
  }

  // Só trava automaticamente quando existe exatamente 1 correspondência inequívoca.
  if (combined.length === 1 && combined[0]) {
    return lockBook(state, combined[0]);
  }

  return {
    ...state,
    input: nextInput,
    candidates: combined.slice(0, 12),
    candidateIndex: 0,
    errorMessage: null,
  };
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
  return lockBook(state, target);
}

/**
 * Valida e aplica a entrada numérica na etapa `CHAPTER`.
 *
 * @param state - Estado atual (com `selectedBook` definido).
 * @param nextInput - Dígitos digitados pelo usuário.
 * @returns Novo estado com validação de limite `[1, chaptersCount]`.
 */
export function applyFastLookupChapterInput(state: FastLookupState, nextInput: string): FastLookupState {
  const book = state.selectedBook;
  if (!book) return state;
  const digits = nextInput.replace(/[^\d]/g, '');
  if (!digits) {
    return { ...state, input: '', chapter: null, errorMessage: null };
  }
  const parsed = Number.parseInt(digits, 10);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > book.chaptersCount) {
    return {
      ...state,
      input: digits,
      chapter: null,
      errorMessage: `Capítulo inválido (1–${book.chaptersCount})`,
    };
  }
  return { ...state, input: digits, chapter: parsed, errorMessage: null };
}

/**
 * Valida e aplica entrada na etapa `VERSE` aceitando versículo único (`"16"`) ou intervalo (`"1-10"`).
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
  const cleaned = nextInput.replace(/[^\d-]/g, '');
  if (!cleaned) {
    return { ...state, input: '', verseStart: null, verseEnd: null, errorMessage: null };
  }
  const match = cleaned.match(/^(\d+)(?:-(\d*))?$/);
  if (!match) {
    return { ...state, input: cleaned, verseStart: null, verseEnd: null, errorMessage: 'Use "16" ou "1-10"' };
  }
  const [, rawStart, rawEnd] = match;
  const startNum = rawStart ? Number.parseInt(rawStart, 10) : 0;
  const limit = maxVerses > 0 ? maxVerses : 176;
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
    return {
      ...INITIAL_FAST_LOOKUP_STATE,
    };
  }
  return state;
}
