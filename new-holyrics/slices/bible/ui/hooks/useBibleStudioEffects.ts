/**
 * @module slices/bible/ui/hooks/useBibleStudioEffects
 * @description Efeitos de ciclo de vida isolados do `useBibleStudioController` (debounce, auto-hide, init, suggest sync e Ctrl+B).
 */

import { useEffect, useRef } from 'react';
import type { Signal } from '@preact/signals-react';
import type { BibleBookSummary, BibleLookupResponse } from '../../contracts/bible-contracts';
import type { OpenChapterOptions } from './bible-studio-actions';
import { resolveInitialStudioTarget } from './bible-studio-helpers';

const FAST_LOOKUP_KEY = 'b' as const;

interface BibleStudioEffectsParams {
  isOpen: boolean;
  allBooks: readonly BibleBookSummary[];
  initialLookup: BibleLookupResponse | null;
  initialDualVersion: string | null;
  searchQuery: Signal<string>;
  debouncedQuery: Signal<string>;
  selectedVersion: Signal<string>;
  dualVersion: Signal<string | null>;
  isFastLookupOpen: Signal<boolean>;
  feedbackMessage: Signal<string | null>;
  suggestBookNumber?: number;
  suggestChapter?: number;
  suggestVerseStart?: number;
  suggestVerseEnd?: number;
  openChapter: (bookNumber: number, chapter: number, opts?: OpenChapterOptions) => Promise<void>;
}

/**
 * Conecta debounce de busca, limpeza de feedback, inicialização ao abrir, sync automático de referências e atalho `Ctrl+B`.
 *
 * @param params - Sinais reativos e callback `openChapter` do controlador.
 */
export function useBibleStudioEffects(params: BibleStudioEffectsParams): void {
  const {
    isOpen,
    allBooks,
    initialLookup,
    initialDualVersion,
    searchQuery,
    debouncedQuery,
    selectedVersion,
    dualVersion,
    isFastLookupOpen,
    feedbackMessage,
    suggestBookNumber,
    suggestChapter,
    suggestVerseStart,
    suggestVerseEnd,
    openChapter,
  } = params;
  const initializedRef = useRef(false);
  const lastSuggestKeyRef = useRef('');

  const rawQuery = searchQuery.value;
  useEffect(() => {
    const timer = setTimeout(() => (debouncedQuery.value = rawQuery), 110);
    return () => clearTimeout(timer);
  }, [rawQuery, debouncedQuery]);

  const currentFeedback = feedbackMessage.value;
  useEffect(() => {
    if (!currentFeedback) return;
    const timer = setTimeout(() => (feedbackMessage.value = null), 2600);
    return () => clearTimeout(timer);
  }, [currentFeedback, feedbackMessage]);

  useEffect(() => {
    if (!isOpen) {
      initializedRef.current = false;
      lastSuggestKeyRef.current = '';
      isFastLookupOpen.value = false;
      return;
    }
    if (initializedRef.current || allBooks.length === 0) return;
    initializedRef.current = true;
    dualVersion.value = initialDualVersion;
    if (initialLookup) selectedVersion.value = initialLookup.version;
    const target = resolveInitialStudioTarget(allBooks, initialLookup, initialDualVersion);
    if (target) void openChapter(target.bookNumber, target.chapter, target.opts);
  });

  const hasActiveDebounced = debouncedQuery.value.trim().length > 0;
  useEffect(() => {
    if (!isOpen || !hasActiveDebounced || suggestBookNumber === undefined || suggestChapter === undefined) return;
    const syncKey = `${suggestBookNumber}:${suggestChapter}:${suggestVerseStart ?? ''}:${suggestVerseEnd ?? ''}:${selectedVersion.value}`;
    if (lastSuggestKeyRef.current === syncKey) return;
    lastSuggestKeyRef.current = syncKey;
    void openChapter(suggestBookNumber, suggestChapter, { focusVerse: suggestVerseStart, rangeEnd: suggestVerseEnd });
  });

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === FAST_LOOKUP_KEY) {
        event.preventDefault();
        isFastLookupOpen.value = !isFastLookupOpen.value;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, isFastLookupOpen]);
}
