/**
 * @module slices/bible/ui/__tests__/fast-lookup-machine.test
 * @description Testes unitários da máquina de estados 3 passos (Busca Rápida inspirada no Holyrics).
 */

import { describe, expect, it } from 'bun:test';
import type { BibleBookSummary } from '../../contracts/bible-contracts';
import {
  applyFastLookupBookInput,
  applyFastLookupChapterInput,
  applyFastLookupVerseInput,
  confirmFastLookupCandidate,
  INITIAL_FAST_LOOKUP_STATE,
  stepBackFastLookup,
} from '../hooks/fast-lookup-machine';

const BOOKS: BibleBookSummary[] = [
  { number: 6, name: 'Josué', abbrev: 'Js', testament: 'AT', chaptersCount: 24 },
  { number: 18, name: 'Jó', abbrev: 'Jó', testament: 'AT', chaptersCount: 42 },
  { number: 29, name: 'Joel', abbrev: 'Jl', testament: 'AT', chaptersCount: 3 },
  { number: 32, name: 'Jonas', abbrev: 'Jn', testament: 'AT', chaptersCount: 4 },
  { number: 43, name: 'João', abbrev: 'Jo', testament: 'NT', chaptersCount: 21 },
];

describe('fast-lookup-machine', () => {
  it('trava "jó" acentuado imediatamente sem confundir com João', () => {
    const next = applyFastLookupBookInput(INITIAL_FAST_LOOKUP_STATE, 'jó', BOOKS);
    expect(next.step).toBe('CHAPTER');
    expect(next.selectedBook?.number).toBe(18);
  });

  it('mantém candidatos visíveis em "jo" ambíguo e permite avançar em "joa"', () => {
    const ambiguous = applyFastLookupBookInput(INITIAL_FAST_LOOKUP_STATE, 'jo', BOOKS);
    expect(ambiguous.step).toBe('BOOK');
    expect(ambiguous.candidates.some(book => book.name === 'Jó')).toBe(true);
    expect(ambiguous.candidates.some(book => book.name === 'João')).toBe(true);

    const unique = applyFastLookupBookInput(ambiguous, 'joa', BOOKS);
    expect(unique.step).toBe('CHAPTER');
    expect(unique.selectedBook?.name).toBe('João');

    const picked = confirmFastLookupCandidate(ambiguous, BOOKS[1]);
    expect(picked.step).toBe('CHAPTER');
    expect(picked.selectedBook?.name).toBe('Jó');
  });

  it('valida capítulo, versículo único, intervalo X–Y e retrocesso', () => {
    const atChapter = applyFastLookupBookInput(INITIAL_FAST_LOOKUP_STATE, 'jó', BOOKS);
    const badChapter = applyFastLookupChapterInput(atChapter, '99');
    expect(badChapter.chapter).toBeNull();
    expect(badChapter.errorMessage).toContain('42');

    const goodChapter = applyFastLookupChapterInput(atChapter, '3');
    expect(goodChapter.chapter).toBe(3);

    const atVerse = { ...goodChapter, step: 'VERSE' as const, input: '' };
    const single = applyFastLookupVerseInput(atVerse, '5', 26);
    expect(single.verseStart).toBe(5);
    expect(single.verseEnd).toBeNull();

    const range = applyFastLookupVerseInput(atVerse, '1-10', 26);
    expect(range.verseStart).toBe(1);
    expect(range.verseEnd).toBe(10);

    const invalidRange = applyFastLookupVerseInput(atVerse, '10-5', 26);
    expect(invalidRange.errorMessage).toBeDefined();

    const backToChapter = stepBackFastLookup(range);
    expect(backToChapter.step).toBe('CHAPTER');
    const backToBook = stepBackFastLookup(backToChapter);
    expect(backToBook.step).toBe('BOOK');
  });
});
