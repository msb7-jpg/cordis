/**
 * @module slices/bible/ui/hooks/useVerseRangeSelection
 * @description Hook reativo baseado em Preact Signals para seleção contígua de versículos (X–Y).
 */

import { useSignal } from '@preact/signals-react';
import { clampVerseNumber, normalizeVerseRange, type VerseRangeBounds } from './verse-range-helpers';

/**
 * Gerencia o estado de seleção por clique simples, `Shift+Clique` ou controles `De–Até`.
 *
 * @returns Estado e ações de seleção de intervalo contíguo.
 */
export function useVerseRangeSelection() {
  const anchorVerse = useSignal<number | null>(null);
  const endVerse = useSignal<number | null>(null);

  const selectedRange: VerseRangeBounds | null =
    anchorVerse.value !== null && endVerse.value !== null
      ? {
          start: Math.min(anchorVerse.value, endVerse.value),
          end: Math.max(anchorVerse.value, endVerse.value),
        }
      : null;

  const selectedCount = selectedRange ? selectedRange.end - selectedRange.start + 1 : 0;

  const selectSingle = (verseNumber: number) => {
    anchorVerse.value = verseNumber;
    endVerse.value = verseNumber;
  };

  const extendTo = (verseNumber: number, maxVerse: number) => {
    if (anchorVerse.value === null) {
      const clamped = clampVerseNumber(verseNumber, maxVerse);
      anchorVerse.value = clamped;
      endVerse.value = clamped;
      return;
    }
    endVerse.value = clampVerseNumber(verseNumber, maxVerse);
  };

  const setRange = (start: number, end: number, maxVerse: number) => {
    const normalized = normalizeVerseRange(start, end, maxVerse);
    anchorVerse.value = normalized.start;
    endVerse.value = normalized.end;
  };

  const clearRange = () => {
    anchorVerse.value = null;
    endVerse.value = null;
  };

  const isVerseInRange = (verseNumber: number): boolean => {
    if (!selectedRange) return false;
    return verseNumber >= selectedRange.start && verseNumber <= selectedRange.end;
  };

  return {
    anchorVerse: anchorVerse.value,
    endVerse: endVerse.value,
    selectedRange,
    selectedCount,
    selectSingle,
    extendTo,
    setRange,
    clearRange,
    isVerseInRange,
  };
}
