/**
 * @module slices/bible/daemon/__tests__/bible-suggest.test
 * @description Testes unitários para listBooks, getChapterVerses, desambiguação `Jó`/`João` e intervalos.
 */

import { describe, expect, it } from 'bun:test';
import { Database } from 'bun:sqlite';
import { BibleRepository } from '../bible-repository';

function createSeededBibleRepo(): BibleRepository {
  const db = new Database(':memory:');
  const repo = new BibleRepository(db);
  repo.seedFromExtractedData(
    {
      language: 'pt',
      version: 'ACF',
      books: [
        { number: 18, name: 'Jó', abbreviation: 'Jó', testament: 'AT', testamentAbbreviation: 'AT' },
        { number: 19, name: 'Salmos', abbreviation: 'Sl', testament: 'AT', testamentAbbreviation: 'AT' },
        { number: 43, name: 'João', abbreviation: 'Jo', testament: 'NT', testamentAbbreviation: 'NT' },
      ],
      verses: [
        { bookNumber: 18, chapter: 3, verse: 1, text: 'Depois disto abriu Jó a sua boca.' },
        { bookNumber: 18, chapter: 3, verse: 2, text: 'E respondeu Jó, dizendo:' },
        { bookNumber: 19, chapter: 23, verse: 1, text: 'O Senhor é o meu pastor, nada me faltará.' },
        { bookNumber: 19, chapter: 23, verse: 2, text: 'Deitar-me faz em verdes pastos.' },
        { bookNumber: 43, chapter: 3, verse: 1, text: 'E havia entre os fariseus um homem chamado Nicodemos.' },
        { bookNumber: 43, chapter: 3, verse: 16, text: 'Porque Deus amou o mundo de tal maneira.' },
        { bookNumber: 43, chapter: 3, verse: 17, text: 'Porque Deus enviou o seu Filho ao mundo.' },
      ],
    },
    'ACF',
    'Almeida Corrigida Fiel',
  );
  return repo;
}

describe('BibleRepository smart navigation & suggest', () => {
  it('lista livros com contagem de capítulos e retorna capítulo completo', () => {
    const repo = createSeededBibleRepo();
    const books = repo.listBooks('ACF');
    expect(books.length).toBe(3);
    expect(books.find(book => book.name === 'João')?.chaptersCount).toBe(3);

    const chapterVerses = repo.getChapterVerses(43, 3, 'ACF');
    expect(chapterVerses.length).toBe(3);
    expect(chapterVerses[1]?.verse).toBe(16);
  });

  it('resolve "Jó 3" diretamente e sinaliza ambiguidade em "jo 3" permitindo desambiguar com book=18', () => {
    const repo = createSeededBibleRepo();

    const exactJob = repo.suggest('Jó 3', 'ACF');
    expect(exactJob.isAmbiguousBook).toBeUndefined();
    expect(exactJob.selectedBookNumber).toBe(18);
    expect(exactJob.verses[0]?.bookName).toBe('Jó');
    expect(exactJob.resolvedLookup?.reference).toBe('Jó 3:1-2');

    const ambiguousJo = repo.suggest('jo 3', 'ACF');
    expect(ambiguousJo.isAmbiguousBook).toBe(true);
    expect(ambiguousJo.books.some(book => book.name === 'Jó')).toBe(true);
    expect(ambiguousJo.books.some(book => book.name === 'João')).toBe(true);

    const forcedJob = repo.suggest('jo 3', 'ACF', 25, 18);
    expect(forcedJob.isAmbiguousBook).toBeUndefined();
    expect(forcedJob.selectedBookNumber).toBe(18);
    expect(forcedJob.verses[0]?.bookName).toBe('Jó');
  });

  it('resolve prefixo de livro, prefixo de versículo, intervalo e FTS5', () => {
    const repo = createSeededBibleRepo();

    const prefixResult = repo.suggest('jo', 'ACF');
    expect(prefixResult.books.some(book => book.name === 'João')).toBe(true);
    expect(prefixResult.books.some(book => book.name === 'Jó')).toBe(true);

    const partialVerse = repo.suggest('jo 3 1', 'ACF');
    expect(partialVerse.verses[0]?.verse).toBe(1);
    expect(partialVerse.verses.some(verse => verse.verse === 16)).toBe(true);

    const rangeRef = repo.suggest('sal 23:1-2', 'ACF');
    expect(rangeRef.resolvedLookup?.reference).toBe('Salmos 23:1-2');
    expect(rangeRef.parsedVerseStart).toBe(1);
    expect(rangeRef.parsedVerseEnd).toBe(2);
    expect(rangeRef.verses.length).toBe(2);

    const keyword = repo.suggest('pastor', 'ACF');
    expect(keyword.verses[0]?.reference).toBe('Salmos 23:1');
  });
});
