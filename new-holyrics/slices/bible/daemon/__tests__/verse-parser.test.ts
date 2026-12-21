/**
 * @module slices/bible/daemon/__tests__/verse-parser.test
 * @description Testes unitários para o micro-parser Unicode, acentos (`Jó` vs `João`), prefixos e intervalos.
 */

import { describe, it, expect } from 'bun:test';
import { parseChapterOrVerseReference, parseVerseReference, isBibleReference } from '../verse-parser';

describe('Bible Micro-Parser (Unicode & Disambiguation)', () => {
  it('reconhece referências abreviadas com espaço "jo 3 16" sinalizando ambiguidade com Jó', () => {
    const parsed = parseVerseReference('jo 3 16');
    expect(parsed).not.toBeNull();
    expect(parsed?.book).toBe('João');
    expect(parsed?.bookNumber).toBe(43);
    expect(parsed?.chapter).toBe(3);
    expect(parsed?.verseStart).toBe(16);
    expect(parsed?.verseEnd).toBeUndefined();
    expect(parsed?.normalized).toBe('João 3:16');
    expect(parsed?.isAmbiguous).toBe(true);
    expect(parsed?.ambiguousBooks?.some(book => book.name === 'Jó')).toBe(true);
  });

  it('resolve "Jó" acentuado diretamente para o livro de Jó (18) sem ambiguidade', () => {
    const single = parseVerseReference('Jó 3:1');
    expect(single?.book).toBe('Jó');
    expect(single?.bookNumber).toBe(18);
    expect(single?.chapter).toBe(3);
    expect(single?.verseStart).toBe(1);
    expect(single?.isAmbiguous).toBeUndefined();

    const range = parseVerseReference('Jó 3:1-10');
    expect(range?.book).toBe('Jó');
    expect(range?.bookNumber).toBe(18);
    expect(range?.verseStart).toBe(1);
    expect(range?.verseEnd).toBe(10);
    expect(range?.normalized).toBe('Jó 3:1-10');

    const chapterOnly = parseChapterOrVerseReference('Jó 3');
    expect(chapterOnly?.book).toBe('Jó');
    expect(chapterOnly?.bookNumber).toBe(18);
    expect(chapterOnly?.chapter).toBe(3);
    expect(chapterOnly?.isChapterOnly).toBe(true);
  });

  it('suporta livros acentuados, ordinais, vírgula e intervalo "a"', () => {
    expect(parseVerseReference('Gênesis 1:1')?.bookNumber).toBe(1);
    expect(parseVerseReference('Êxodo 3:14')?.bookNumber).toBe(2);
    expect(parseVerseReference('1 Coríntios 13:4-8')?.normalized).toBe('1 Coríntios 13:4-8');
    expect(parseVerseReference('1o Cor 13 4 a 8')?.normalized).toBe('1 Coríntios 13:4-8');
    expect(parseVerseReference('jo 3,16-18')?.normalized).toBe('João 3:16-18');
    expect(parseVerseReference('sal 23 1-6')?.normalized).toBe('Salmos 23:1-6');
    expect(parseVerseReference('mat 5:3')?.normalized).toBe('Mateus 5:3');
    expect(parseVerseReference('apoc 21:4')?.normalized).toBe('Apocalipse 21:4');
  });

  it('respeita preferredBookNumber na desambiguação explícita', () => {
    const disambiguated = parseVerseReference('jo 3:1-5', 18);
    expect(disambiguated?.book).toBe('Jó');
    expect(disambiguated?.bookNumber).toBe(18);
    expect(disambiguated?.isAmbiguous).toBeUndefined();
  });

  it('valida isBibleReference corretamente', () => {
    expect(isBibleReference('jo 3 16')).toBe(true);
    expect(isBibleReference('Jó 3:1-10')).toBe(true);
    expect(isBibleReference('sl 23:1-4')).toBe(true);
    expect(isBibleReference('Grande é o Senhor')).toBe(false);
    expect(isBibleReference('')).toBe(false);
  });

  it('retorna null para formatos inválidos ou livros desconhecidos', () => {
    expect(parseVerseReference('')).toBeNull();
    expect(parseVerseReference('hino avulso')).toBeNull();
    expect(parseVerseReference('hino avulso 1 2')).toBeNull();
    expect(parseVerseReference('jo')).toBeNull();
    expect(parseVerseReference('jo -1 0')).toBeNull();
    expect(parseVerseReference('jo 3:10-5')).toBeNull();
  });
});
