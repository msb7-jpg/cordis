import { describe, expect, test } from 'bun:test';
import {
  LUMIKIT_ICON_SIZE,
  buildLumikitIconRgba,
  decodeLumikitIconRle,
  hasLumikitIconPixels,
} from '../utils/lumikit-icon-decoder';

describe('lumikit-icon-decoder', () => {
  test('expande sequências RLE simples e limita ao tamanho máximo 32x32', () => {
    expect(decodeLumikitIconRle('A3X2B')).toBe('AAAXXB');
    expect(decodeLumikitIconRle('A2000')).toHaveLength(LUMIKIT_ICON_SIZE * LUMIKIT_ICON_SIZE);
    expect(decodeLumikitIconRle('')).toBe('');
  });

  test('trata o primeiro pixel como transparente ao verificar conteúdo visível', () => {
    expect(hasLumikitIconPixels('')).toBe(false);
    expect(hasLumikitIconPixels('XXXXXX')).toBe(false);
    expect(hasLumikitIconPixels('XXAXX')).toBe(true);
  });

  test('gera buffer RGBA usando a paleta VCOLORS com primeiro pixel transparente', () => {
    const rgba = buildLumikitIconRgba('XGO');
    // pixel 0 ('X') => transparent
    expect(rgba[3]).toBe(0);
    // pixel 1 ('G') => #FF0000
    expect(Array.from(rgba.slice(4, 8))).toEqual([255, 0, 0, 255]);
    // pixel 2 ('O') => #0000FF
    expect(Array.from(rgba.slice(8, 12))).toEqual([0, 0, 255, 255]);
  });
});
