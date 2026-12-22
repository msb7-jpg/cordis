/**
 * @module slices/bible/contracts/__tests__/verse-parser.test
 * @description Suíte abrangente do micro-parser Unicode: 66 livros, aliases, ambiguidades, separadores, ordinais,
 * numerais romanos, referências sem espaço, livros de capítulo único e entradas inválidas.
 */

import { describe, it, expect } from 'bun:test';
import { CANONICAL_BOOK_LIST, resolveBookCandidates } from '../bible-books-catalog';
import { parseChapterOrVerseReference, parseVerseReference, isBibleReference } from '../verse-parser';

describe('verse-parser · catálogo completo (66 livros)', () => {
  it('contém exatamente 66 livros numerados de 1 a 66', () => {
    expect(CANONICAL_BOOK_LIST.length).toBe(66);
    expect(CANONICAL_BOOK_LIST.map(book => book.number)).toEqual(Array.from({ length: 66 }, (_, idx) => idx + 1));
  });

  for (const book of CANONICAL_BOOK_LIST) {
    it(`resolve ${book.name} (#${book.number}) por nome completo, sigla e sem acento`, () => {
      expect(parseVerseReference(`${book.name} 1:1`)?.bookNumber).toBe(book.number);
      expect(parseChapterOrVerseReference(`${book.name} 1`)?.bookNumber).toBe(book.number);
      const unaccented = book.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const unaccentedRef = parseVerseReference(`${unaccented} 1:1`);
      const unaccentedNumbers = unaccentedRef?.ambiguousBooks?.map(entry => entry.number) ?? [
        unaccentedRef?.bookNumber,
      ];
      expect(unaccentedNumbers).toContain(book.number);
      const byAbbrev = parseVerseReference(`${book.abbreviation} 1:1`);
      expect(byAbbrev?.bookNumber).toBe(book.number);
    });
  }
});

describe('verse-parser · João 3:16 em todos os formatos', () => {
  const JOAO_316_FORMATS = [
    'joao 3:16',
    'João 3:16',
    'JOÃO 3:16',
    'joao3:16',
    'joão3:16',
    'joao 3 16',
    'joao 3,16',
    'joao 3.16',
    'Jo. 3.16',
    'Jo.3.16',
    '  joao   3 : 16  ',
  ];
  for (const format of JOAO_316_FORMATS) {
    it(`"${format}" → João 3:16`, () => {
      const parsed = parseVerseReference(format);
      expect(parsed?.bookNumber).toBe(43);
      expect(parsed?.chapter).toBe(3);
      expect(parsed?.verseStart).toBe(16);
      expect(parsed?.verseEnd).toBeUndefined();
      expect(parsed?.normalized).toBe('João 3:16');
    });
  }

  it('"jo3:16" e "jo 3 16" resolvem João sinalizando ambiguidade com Jó', () => {
    for (const format of ['jo3:16', 'jo 3 16', 'jo 3:16']) {
      const parsed = parseVerseReference(format);
      expect(parsed?.bookNumber).toBe(43);
      expect(parsed?.isAmbiguous).toBe(true);
      expect(parsed?.ambiguousBooks?.[0]?.name).toBe('João');
      expect(parsed?.ambiguousBooks?.some(book => book.name === 'Jó')).toBe(true);
    }
  });
});

describe('verse-parser · Jó vs João (acentos)', () => {
  it('resolve "Jó" acentuado diretamente para Jó (18) sem ambiguidade', () => {
    for (const format of ['Jó 3:1', 'jó 3:1', 'JÓ 3:1', 'jó3:1']) {
      const parsed = parseVerseReference(format);
      expect(parsed?.bookNumber).toBe(18);
      expect(parsed?.isAmbiguous).toBeUndefined();
    }
  });

  it('aceita intervalos de Jó com hífen, travessões e espaços extras', () => {
    for (const format of ['Jó 3:1-10', 'Jó 3:1–10', 'Jó 3:1—10', 'jó3:1-10', '  Jó   3 : 1 - 10  ', 'Jó 3:1 a 10']) {
      const parsed = parseVerseReference(format);
      expect(parsed?.normalized).toBe('Jó 3:1-10');
    }
  });

  it('aceita "job" como alias de Jó e capítulo isolado "Jó 3"', () => {
    expect(parseVerseReference('job 3:1')?.bookNumber).toBe(18);
    const chapterOnly = parseChapterOrVerseReference('Jó 3');
    expect(chapterOnly?.bookNumber).toBe(18);
    expect(chapterOnly?.isChapterOnly).toBe(true);
  });

  it('respeita preferredBookNumber na desambiguação explícita', () => {
    const disambiguated = parseVerseReference('jo 3:1-5', 18);
    expect(disambiguated?.book).toBe('Jó');
    expect(disambiguated?.isAmbiguous).toBeUndefined();
  });

  it('ordena candidatos de "jo" com João antes de Jó', () => {
    const resolution = resolveBookCandidates('jo');
    expect(resolution.isAmbiguous).toBe(true);
    expect(resolution.books[0]?.number).toBe(43);
    expect(resolution.books[1]?.number).toBe(18);
  });
});

describe('verse-parser · livros numerados, ordinais e numerais romanos', () => {
  const CASES: ReadonlyArray<readonly [string, string]> = [
    ['1 Coríntios 13:4-8', '1 Coríntios 13:4-8'],
    ['1co13:4-8', '1 Coríntios 13:4-8'],
    ['1 co 13:4-8', '1 Coríntios 13:4-8'],
    ['1o Cor 13 4 a 8', '1 Coríntios 13:4-8'],
    ['1.Co 13.4', '1 Coríntios 13:4'],
    ['I Coríntios 13:4-8', '1 Coríntios 13:4-8'],
    ['2ª Coríntios 5:17', '2 Coríntios 5:17'],
    ['II Reis 2:1', '2 Reis 2:1'],
    ['1º João 4:8', '1 João 4:8'],
    ['1 jo 4:8', '1 João 4:8'],
    ['III João 1:2', '3 João 1:2'],
    ['2 sm 7:1', '2 Samuel 7:1'],
    ['1 Ts 5:17', '1 Tessalonicenses 5:17'],
  ];
  for (const [input, expected] of CASES) {
    it(`"${input}" → ${expected}`, () => {
      expect(parseVerseReference(input)?.normalized).toBe(expected);
    });
  }
});

describe('verse-parser · aliases e nomes compostos', () => {
  const CASES: ReadonlyArray<readonly [string, number]> = [
    ['cantares 2:1', 22],
    ['Cântico dos Cânticos 2:1', 22],
    ['Cânticos dos Cânticos 2:1', 22],
    ['Atos dos Apóstolos 2:1', 44],
    ['atos dos apostolos 2:1-4', 44],
    ['fl 4:13', 50],
    ['fil 4:13', 50],
    ['Fp 4:13', 50],
    ['flm 1:6', 57],
    ['salmo 23:1', 19],
    ['sl23:1-6', 19],
    ['proverbio 3:5', 20],
    ['gn1:1', 1],
    ['Êxodo 3:14', 2],
    ['apoc 21:4', 66],
    ['Lamentações de Jeremias 3:22', 25],
  ];
  for (const [input, bookNumber] of CASES) {
    it(`"${input}" → livro #${bookNumber}`, () => {
      expect(parseVerseReference(input)?.bookNumber).toBe(bookNumber);
    });
  }
});

describe('verse-parser · capítulo isolado', () => {
  const CASES: ReadonlyArray<readonly [string, number, number]> = [
    ['Salmos 23', 19, 23],
    ['joao3', 43, 3],
    ['1co13', 46, 13],
    ['Atos dos Apóstolos 2', 44, 2],
    ['Judas 1', 65, 1],
  ];
  for (const [input, bookNumber, chapter] of CASES) {
    it(`"${input}" → #${bookNumber} cap. ${chapter}`, () => {
      const parsed = parseChapterOrVerseReference(input);
      expect(parsed?.bookNumber).toBe(bookNumber);
      expect(parsed?.chapter).toBe(chapter);
      expect(parsed?.isChapterOnly).toBe(true);
    });
  }
});

describe('verse-parser · livros de capítulo único', () => {
  const CASES: ReadonlyArray<readonly [string, string]> = [
    ['Judas 24', 'Judas 1:24'],
    ['Judas 24-25', 'Judas 1:24-25'],
    ['Judas 1:24', 'Judas 1:24'],
    ['Filemom 6', 'Filemom 1:6'],
    ['Filemom 6 a 8', 'Filemom 1:6-8'],
    ['Obadias 15', 'Obadias 1:15'],
    ['2 João 6', '2 João 1:6'],
    ['3 João 2', '3 João 1:2'],
  ];
  for (const [input, expected] of CASES) {
    it(`"${input}" → ${expected}`, () => {
      expect(parseVerseReference(input)?.normalized).toBe(expected);
    });
  }

  it('não aplica o atalho de versículo em livros com vários capítulos', () => {
    expect(parseVerseReference('Salmos 23')).toBeNull();
    expect(parseVerseReference('Salmos 1-3')).toBeNull();
    expect(parseChapterOrVerseReference('Salmos 1-3')).toBeNull();
  });
});

describe('verse-parser · entradas inválidas', () => {
  const INVALID = [
    '',
    '   ',
    '1 2 3',
    '13:4',
    'jo',
    'jo 0:1',
    'jo 3:0',
    'jo -1 0',
    'jo 3:10-5',
    'hino avulso',
    'hino avulso 1 2',
    'Grande é o Senhor',
  ];
  for (const input of INVALID) {
    it(`rejeita "${input}"`, () => {
      expect(parseVerseReference(input)).toBeNull();
      expect(isBibleReference(input)).toBe(false);
    });
  }

  it('isBibleReference reconhece referências válidas', () => {
    expect(isBibleReference('jo 3 16')).toBe(true);
    expect(isBibleReference('joao3:16')).toBe(true);
    expect(isBibleReference('Jó 3:1-10')).toBe(true);
  });

  it('colapsa intervalos degenerados "16-16" para versículo único', () => {
    const parsed = parseVerseReference('joao 3:16-16');
    expect(parsed?.verseEnd).toBeUndefined();
    expect(parsed?.normalized).toBe('João 3:16');
  });
});
