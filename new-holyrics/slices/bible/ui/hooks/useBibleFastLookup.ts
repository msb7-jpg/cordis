/**
 * @module slices/bible/ui/hooks/useBibleFastLookup
 * @description Hook controlador do overlay de Busca Rápida 3 passos (`Livro → Capítulo → Versículo/Intervalo`).
 */

import { useEffect, type KeyboardEvent } from 'react';
import { useSignal } from '@preact/signals-react';
import type { BibleBookSummary } from '../../contracts/bible-contracts';
import { bibleService } from '../services/bible-service';
import {
  applyFastLookupBookInput,
  applyFastLookupChapterInput,
  applyFastLookupVerseInput,
  confirmFastLookupCandidate,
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
} as const;
const NEXT_KEYS: ReadonlySet<string> = new Set(['ArrowRight', 'ArrowDown']);
const PREV_KEYS: ReadonlySet<string> = new Set(['ArrowLeft', 'ArrowUp']);
const CONFIRM_KEYS: ReadonlySet<string> = new Set(['Enter', ' ', ':']);

/**
 * Gerencia teclado, validação de capítulos/versículos e submissão da Busca Rápida 3 passos.
 *
 * @param options - Estado de abertura, livros instalados e callbacks de confirmação.
 * @returns Estado reativo e handlers do overlay.
 */
export function useBibleFastLookup(options: UseBibleFastLookupOptions) {
  const { isOpen, books, version, onClose, onCommit } = options;
  const machine = useSignal<FastLookupState>(INITIAL_FAST_LOOKUP_STATE);
  const maxVerses = useSignal(0);

  useEffect(() => {
    if (!isOpen) return;
    machine.value = INITIAL_FAST_LOOKUP_STATE;
    maxVerses.value = 0;
  }, [isOpen, machine, maxVerses]);

  const currentBook = machine.value.selectedBook;
  const currentChapter = machine.value.chapter;
  const currentStep = machine.value.step;

  useEffect(() => {
    if (!isOpen || currentStep !== 'VERSE' || !currentBook || !currentChapter) return;
    let active = true;
    void bibleService
      .getChapter(currentBook.number, currentChapter, version)
      .then(lookup => {
        if (active) maxVerses.value = lookup.verses.length;
      })
      .catch(() => {
        if (active) maxVerses.value = 0;
      });
    return () => {
      active = false;
    };
  }, [isOpen, currentStep, currentBook, currentChapter, version, maxVerses]);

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
    machine.value = applyFastLookupVerseInput(state, nextValue, maxVerses.value);
  };

  const commitCurrent = (action: FastLookupCommitAction) => {
    const state = machine.value;
    if (!state.selectedBook || !state.chapter) return;
    onCommit(
      {
        book: state.selectedBook,
        chapter: state.chapter,
        verseStart: state.verseStart ?? undefined,
        verseEnd: state.verseEnd ?? undefined,
      },
      action,
    );
    onClose();
  };

  function handleBookStepKey(event: KeyboardEvent<HTMLInputElement>, state: FastLookupState): FastLookupState | null {
    if (NEXT_KEYS.has(event.key)) {
      event.preventDefault();
      return moveFastLookupCandidate(state, 1);
    }
    if (PREV_KEYS.has(event.key)) {
      event.preventDefault();
      return moveFastLookupCandidate(state, -1);
    }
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
      maxVerses.value = 0;
      machine.value = { ...state, step: 'VERSE', input: '', errorMessage: null };
      return;
    }
    if (state.step === 'VERSE' && event.key === KEYS.ENTER) {
      event.preventDefault();
      commitCurrent(resolveEnterAction(event));
    }
  };

  return {
    state: machine.value,
    maxVerses: maxVerses.value,
    handleInputChange,
    handleKeyDown,
    handlePickCandidate: (book: BibleBookSummary) => {
      machine.value = confirmFastLookupCandidate(machine.value, book);
    },
    handleStepBack: () => {
      machine.value = stepBackFastLookup(machine.value);
    },
    commitCurrent,
  };
}
