/**
 * @module slices/bible/ui/hooks/useBibleFastLookup
 * @description Hook controlador do overlay de Busca Rápida 3 passos (`Livro → Capítulo → Versículo/Intervalo`) com prévia ao vivo.
 */

import { useEffect, type KeyboardEvent } from 'react';
import { useSignal } from '@preact/signals-react';
import type { BibleBookSummary, BibleVerse } from '../../contracts/bible-contracts';
import { bibleService } from '../services/bible-service';
import {
  advanceFastLookupToVerse,
  applyFastLookupBookInput,
  applyFastLookupChapterInput,
  applyFastLookupVerseInput,
  confirmFastLookupCandidate,
  filterFastLookupPreviewVerses,
  INITIAL_FAST_LOOKUP_STATE,
  moveFastLookupCandidate,
  stepBackFastLookup,
  type FastLookupState,
} from './fast-lookup-machine';

/**
 * Ação de conclusão disparada ao confirmar uma passagem na Busca Rápida.
 */
export type FastLookupCommitAction = 'OPEN' | 'PROJECT' | 'ADD_TO_LITURGY';

interface UseBibleFastLookupOptions {
  isOpen: boolean;
  books: readonly BibleBookSummary[];
  version: string;
  onClose: () => void;
  onCommit: (
    payload: {
      book: BibleBookSummary;
      chapter: number;
      verseStart?: number;
      verseEnd?: number;
    },
    action: FastLookupCommitAction,
  ) => void;
}

const KEYS = {
  ESCAPE: 'Escape',
  BACKSPACE: 'Backspace',
  ENTER: 'Enter',
  SPACE: ' ',
} as const;
const NEXT_KEYS: ReadonlySet<string> = new Set(['ArrowRight', 'ArrowDown']);
const PREV_KEYS: ReadonlySet<string> = new Set(['ArrowLeft', 'ArrowUp']);
const CONFIRM_KEYS: ReadonlySet<string> = new Set(['Enter', ' ', ':']);
const NUMBERED_BOOK_PREFIX_REGEX = /^[1-3][ºªo]?$/iu;

function handleBookStepKey(event: KeyboardEvent<HTMLInputElement>, state: FastLookupState): FastLookupState | null {
  if (NEXT_KEYS.has(event.key)) {
    event.preventDefault();
    return moveFastLookupCandidate(state, 1);
  }
  if (PREV_KEYS.has(event.key)) {
    event.preventDefault();
    return moveFastLookupCandidate(state, -1);
  }
  // Espaço após "1", "2" ou "3" faz parte do nome ("1 João", "2 Coríntios"): nunca confirma "1 Samuel".
  if (event.key === KEYS.SPACE && NUMBERED_BOOK_PREFIX_REGEX.test(state.input.trim())) return null;
  if (CONFIRM_KEYS.has(event.key) && state.candidates.length > 0) {
    event.preventDefault();
    return confirmFastLookupCandidate(state);
  }
  return null;
}

function resolveEnterAction(event: KeyboardEvent<HTMLInputElement>): FastLookupCommitAction {
  if (event.ctrlKey || event.metaKey) return 'PROJECT';
  if (event.altKey) return 'ADD_TO_LITURGY';
  return 'OPEN';
}

/**
 * Gerencia teclado, validação de capítulos/versículos, prévia dos versículos e submissão da Busca Rápida 3 passos.
 *
 * @param options - Estado de abertura, livros instalados e callbacks de confirmação.
 * @returns Estado reativo e handlers do overlay.
 */
export function useBibleFastLookup(options: UseBibleFastLookupOptions) {
  const { isOpen, books, version, onClose, onCommit } = options;
  const machine = useSignal<FastLookupState>(INITIAL_FAST_LOOKUP_STATE);
  const chapterVerses = useSignal<BibleVerse[]>([]);
  const isLoadingVerses = useSignal(false);

  useEffect(() => {
    if (!isOpen) return;
    machine.value = INITIAL_FAST_LOOKUP_STATE;
    chapterVerses.value = [];
  }, [isOpen, machine, chapterVerses]);

  const currentBook = machine.value.selectedBook;
  const currentChapter = machine.value.chapter;

  useEffect(() => {
    chapterVerses.value = [];
    if (!isOpen || !currentBook || currentChapter === null) return;
    let active = true;
    isLoadingVerses.value = true;
    void bibleService
      .getChapter(currentBook.number, currentChapter, version)
      .then(lookup => {
        if (!active) return;
        chapterVerses.value = lookup.verses;
        const state = machine.value;
        if (state.step === 'VERSE' && state.input) {
          machine.value = applyFastLookupVerseInput(state, state.input, lookup.verses.length);
        }
      })
      .catch(() => {
        if (active) chapterVerses.value = [];
      })
      .finally(() => {
        if (active) isLoadingVerses.value = false;
      });
    return () => {
      active = false;
    };
  }, [isOpen, currentBook, currentChapter, version, machine, chapterVerses, isLoadingVerses]);

  const handleInputChange = (nextValue: string) => {
    const state = machine.value;
    if (state.step === 'BOOK') {
      machine.value = applyFastLookupBookInput(state, nextValue, books);
      return;
    }
    if (state.step === 'CHAPTER') {
      machine.value = applyFastLookupChapterInput(state, nextValue);
      return;
    }
    machine.value = applyFastLookupVerseInput(state, nextValue, chapterVerses.value.length);
  };

  const commitCurrent = (action: FastLookupCommitAction, explicitVerse?: number) => {
    const state = machine.value;
    if (!state.selectedBook || !state.chapter) return;
    onCommit(
      {
        book: state.selectedBook,
        chapter: state.chapter,
        verseStart: explicitVerse ?? state.verseStart ?? undefined,
        verseEnd: explicitVerse !== undefined ? undefined : (state.verseEnd ?? undefined),
      },
      action,
    );
    onClose();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const state = machine.value;
    if (event.key === KEYS.ESCAPE) {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key === KEYS.BACKSPACE && state.input.length === 0) {
      event.preventDefault();
      machine.value = stepBackFastLookup(state);
      return;
    }
    if (state.step === 'BOOK') {
      const nextState = handleBookStepKey(event, state);
      if (nextState) machine.value = nextState;
      return;
    }
    if (state.step === 'CHAPTER' && CONFIRM_KEYS.has(event.key) && state.chapter !== null) {
      event.preventDefault();
      machine.value = advanceFastLookupToVerse(state);
      return;
    }
    if (state.step === 'VERSE' && event.key === KEYS.ENTER) {
      event.preventDefault();
      commitCurrent(resolveEnterAction(event));
    }
  };

  return {
    state: machine.value,
    maxVerses: chapterVerses.value.length,
    previewVerses: filterFastLookupPreviewVerses(chapterVerses.value, machine.value),
    isLoadingVerses: isLoadingVerses.value,
    handleInputChange,
    handleKeyDown,
    handlePickCandidate: (book: BibleBookSummary) => {
      machine.value = confirmFastLookupCandidate(machine.value, book);
    },
    handlePickPreviewVerse: (verseNumber: number, action: FastLookupCommitAction) => commitCurrent(action, verseNumber),
    handleStepBack: () => {
      machine.value = stepBackFastLookup(machine.value);
    },
    commitCurrent,
  };
}
