/**
 * @module slices/bible/ui/hooks/useBibleStudioEffects
 * @description Efeitos de ciclo de vida isolados do `useBibleStudioController` (debounce, auto-hide, init e suggest sync).
 */

import { useEffect, useRef } from 'react';
import type { Signal } from '@preact/signals-react';
import type { BibleBookSummary, BibleLookupResponse } from '../../contracts/bible-contracts';
import type { OpenChapterOptions } from '../utils/bible-studio-actions';
import { resolveInitialStudioTarget } from '../utils/bible-studio-helpers';

const ARROW_LEFT_KEY = 'ArrowLeft' as const;
const ARROW_RIGHT_KEY = 'ArrowRight' as const;
const EDITABLE_ELEMENT_TAGS: ReadonlySet<string> = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

interface BibleStudioEffectsParams {
  isOpen: boolean;
  allBooks: readonly BibleBookSummary[];
  initialLookup: BibleLookupResponse | null;
  initialDualVersion: string | null;
  searchQuery: Signal<string>;
  debouncedQuery: Signal<string>;
  selectedVersion: Signal<string>;
  dualVersion: Signal<string | null>;
  feedbackMessage: Signal<string | null>;
  optimisticLive?: Signal<{ chapterKey: string; verse: number } | null>;
  serverLiveVerse?: number | null;
  currentChapterKey?: string;
  suggestBookNumber?: number;
  suggestChapter?: number;
  suggestVerseStart?: number;
  suggestVerseEnd?: number;
  openChapter: (bookNumber: number, chapter: number, opts?: OpenChapterOptions) => Promise<void>;
  onStepVerse?: (delta: -1 | 1, isRepeat?: boolean) => void;
}

/**
 * Conecta debounce de busca, limpeza de feedback, inicialização ao abrir e sync automático de referências.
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
    feedbackMessage,
    optimisticLive,
    serverLiveVerse,
    currentChapterKey,
    suggestBookNumber,
    suggestChapter,
    suggestVerseStart,
    suggestVerseEnd,
    openChapter,
    onStepVerse,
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

  const currentOptimistic = optimisticLive?.value ?? null;
  useEffect(() => {
    if (!optimisticLive || !currentOptimistic) return;
    if (currentOptimistic.chapterKey !== currentChapterKey || serverLiveVerse === currentOptimistic.verse) {
      optimisticLive.value = null;
      return;
    }
    const timer = setTimeout(() => {
      if (optimisticLive.value === currentOptimistic) optimisticLive.value = null;
    }, 900);
    return () => clearTimeout(timer);
  }, [optimisticLive, currentOptimistic, currentChapterKey, serverLiveVerse]);

  useEffect(() => {
    if (!isOpen) {
      initializedRef.current = false;
      lastSuggestKeyRef.current = '';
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
    if (!isOpen || !onStepVerse) return;
    const handleArrowKey = (event: KeyboardEvent) => {
      if (event.key !== ARROW_LEFT_KEY && event.key !== ARROW_RIGHT_KEY) return;
      const target = event.target as HTMLElement | null;
      if (target && (EDITABLE_ELEMENT_TAGS.has(target.tagName) || target.isContentEditable)) {
        return;
      }
      event.preventDefault();
      onStepVerse(event.key === ARROW_LEFT_KEY ? -1 : 1, event.repeat);
    };
    window.addEventListener('keydown', handleArrowKey);
    return () => window.removeEventListener('keydown', handleArrowKey);
  }, [isOpen, onStepVerse]);
}
