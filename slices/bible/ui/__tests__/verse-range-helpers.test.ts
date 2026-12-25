/**
 * @module slices/bible/ui/__tests__/verse-range-helpers.test
 * @description Testes unitários para seleção contígua X–Y, clamping e recorte com Dual Version.
 */

import { describe, expect, it } from 'bun:test';
import type { BibleLookupResponse } from '../../contracts/bible-contracts';
import {
  buildRangeLookup,
  formatVerseSelectionReference,
  normalizeVerseRange,
  resolveBibleDragReference,
} from '../hooks/verse-range-helpers';

const SAMPLE_CHAPTER: BibleLookupResponse = {
  reference: 'Jó 3:1-3',
  book: 'Jó',
  chapter: 3,
  verseStart: 1,
  verseEnd: 3,
  version: 'ACF',
  dualVersion: 'NVI',
  verses: [
    { id: '1', bibleId: 'ACF', bookNumber: 18, bookName: 'Jó', bookAbbrev: 'Jó', chapter: 3, verse: 1, text: 'V1' },
    { id: '2', bibleId: 'ACF', bookNumber: 18, bookName: 'Jó', bookAbbrev: 'Jó', chapter: 3, verse: 2, text: 'V2' },
    { id: '3', bibleId: 'ACF', bookNumber: 18, bookName: 'Jó', bookAbbrev: 'Jó', chapter: 3, verse: 3, text: 'V3' },
  ],
  secondaryVerses: [
    { id: 's1', bibleId: 'NVI', bookNumber: 18, bookName: 'Jó', bookAbbrev: 'Jó', chapter: 3, verse: 1, text: 'S1' },
    { id: 's2', bibleId: 'NVI', bookNumber: 18, bookName: 'Jó', bookAbbrev: 'Jó', chapter: 3, verse: 2, text: 'S2' },
    { id: 's3', bibleId: 'NVI', bookNumber: 18, bookName: 'Jó', bookAbbrev: 'Jó', chapter: 3, verse: 3, text: 'S3' },
  ],
};

describe('verse-range-helpers', () => {
  it('normaliza e ordena intervalos em ambas as direções com clamping', () => {
    expect(normalizeVerseRange(5, 2, 10)).toEqual({ start: 2, end: 5 });
    expect(normalizeVerseRange(-3, 99, 26)).toEqual({ start: 1, end: 26 });
  });

  it('formata referência única, intervalo e capítulo inteiro', () => {
    expect(formatVerseSelectionReference('Jó', 3, null, 26)).toBe('Jó 3:1-26');
    expect(formatVerseSelectionReference('Jó', 3, { start: 5, end: 5 }, 26)).toBe('Jó 3:5');
    expect(formatVerseSelectionReference('Jó', 3, { start: 1, end: 10 }, 26)).toBe('Jó 3:1-10');
  });

  it('recorta lookup preservando alinhamento da 2ª tradução (Dual Version)', () => {
    const sliced = buildRangeLookup(SAMPLE_CHAPTER, { start: 2, end: 3 });
    expect(sliced.reference).toBe('Jó 3:2-3');
    expect(sliced.verses.map(item => item.text)).toEqual(['V2', 'V3']);
    expect(sliced.secondaryVerses?.map(item => item.text)).toEqual(['S2', 'S3']);
  });

  it('resolve referência de drag usando intervalo multi-versículo apenas quando arraste inicia dentro da seleção', () => {
    expect(resolveBibleDragReference('Jó', 3, 2, { start: 2, end: 5 }, 26)).toBe('Jó 3:2-5');
    expect(resolveBibleDragReference('Jó', 3, 7, { start: 2, end: 5 }, 26)).toBe('Jó 3:7');
    expect(resolveBibleDragReference('Jó', 3, 2, { start: 2, end: 2 }, 26)).toBe('Jó 3:2');
    expect(resolveBibleDragReference('Jó', 3, 4, null, 26)).toBe('Jó 3:4');
  });
});
