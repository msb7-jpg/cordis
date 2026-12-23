/**
 * @module slices/liturgy/contracts/__tests__/note-slide-helpers.test
 * @description Testes unitários para normalização e divisão multi-slide de anotações de culto.
 */

import { describe, expect, it } from 'bun:test';
import { normalizeNoteLines, parseNoteContentToSlides } from '../note-slide-helpers';

describe('note-slide-helpers', () => {
  it('normaliza linhas removendo espaços extras e colapsando linhas em branco consecutivas', () => {
    const result = normalizeNoteLines('  Linha 1  \r\n\r\n\r\nLinha 2\n  ');
    expect(result).toEqual(['Linha 1', '', 'Linha 2']);
  });

  it('divide blocos separados por linha em branco em múltiplos slides', () => {
    const slides = parseNoteContentToSlides(['Slide 1 A', 'Slide 1 B', '', 'Slide 2 único'], 'Avisos');
    expect(slides).toEqual([
      { content: ['Slide 1 A', 'Slide 1 B'], reference: 'Avisos' },
      { content: ['Slide 2 único'], reference: 'Avisos' },
    ]);
  });

  it('retorna lista vazia quando só há linhas em branco', () => {
    expect(parseNoteContentToSlides(['', '   '])).toEqual([]);
  });
});
