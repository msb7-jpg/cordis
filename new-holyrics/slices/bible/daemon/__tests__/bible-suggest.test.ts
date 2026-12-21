/**
 * @module slices/bible/daemon/__tests__/bible-suggest.test
 * @description Testes unitários para listBooks, getChapterVerses e sugestões progressivas (`suggest`).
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
        { number: 19, name: 'Salmos', abbreviation: 'Sl', testament: 'AT', testamentAbbreviation: 'AT' },
        { number: 43, name: 'João', abbreviation: 'Jo', testament: 'NT', testamentAbbreviation: 'NT' },
      ],
      verses: [
        { bookNumber: 19, chapter: 23, verse: 1, text: 'O Senhor é o meu pastor, nada me faltará.' },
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
    expect(books.length).toBe(2);
    expect(books.find(book => book.name === 'João')?.chaptersCount).toBe(3);

    const chapterVerses = repo.getChapterVerses(43, 3, 'ACF');
    expect(chapterVerses.length).toBe(3);
    expect(chapterVerses[1]?.verse).toBe(16);
  });

  it('resolve prefixo de livro, capítulo parcial, prefixo de versículo, ref completa e FTS5', () => {
    const repo = createSeededBibleRepo();

    const prefixResult = repo.suggest('jo', 'ACF');
    expect(prefixResult.books.some(book => book.name === 'João')).toBe(true);

    const chapterResult = repo.suggest('jo 3', 'ACF');
    expect(chapterResult.verses.length).toBe(3);

    const partialVerse = repo.suggest('jo 3 1', 'ACF');
    expect(partialVerse.verses[0]?.verse).toBe(1);
    expect(partialVerse.verses.some(verse => verse.verse === 16)).toBe(true);

    const exactRef = repo.suggest('jo 3 16', 'ACF');
    expect(exactRef.resolvedLookup?.reference).toBe('João 3:16');
    expect(exactRef.verses.length).toBe(1);

    const keyword = repo.suggest('pastor', 'ACF');
    expect(keyword.verses[0]?.reference).toBe('Salmos 23:1');
  });
});
