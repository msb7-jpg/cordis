/**
 * @module slices/automation/ui/utils/lumikit-icon-decoder
 * @description Decodificador puro dos ícones bitmap 32×32 em RLE do WebRemote do Lumikit SHOW (`VCOLORS`).
 */

/** Dimensão lateral (em pixels) dos ícones retornados por `edmx_get_icons`. */
export const LUMIKIT_ICON_SIZE = 32;

const MAX_RLE_RUN = LUMIKIT_ICON_SIZE * LUMIKIT_ICON_SIZE;
const FALLBACK_COLOR = '#000000';

/**
 * Paleta fixa `VCOLORS` utilizada pelo Lumikit SHOW RC para mapear caracteres RLE em RGB.
 */
const LUMIKIT_VCOLORS: Readonly<Record<string, string>> = {
  A: '#FFFFFF',
  B: '#FFFF80',
  C: '#FFFF00',
  D: '#BCCA0D',
  E: '#FF9F9F',
  F: '#FF5353',
  G: '#FF0000',
  H: '#C11717',
  I: '#FF80FF',
  J: '#FF00FF',
  K: '#92257E',
  L: '#793DBC',
  M: '#00FFFF',
  N: '#0080FF',
  O: '#0000FF',
  P: '#0000A0',
  Q: '#80FF80',
  R: '#00FF40',
  S: '#00FF00',
  T: '#004000',
  U: '#F3BD4B',
  V: '#FD8000',
  W: '#804000',
  X: '#000000',
  i: '#FFE6C8',
  j: '#DCEBFF',
  k: '#AAFF00',
  l: '#00B2AA',
  m: '#80FFFF',
  n: '#8000C0',
  o: '#B57EFF',
  p: '#FF69B4',
  q: '#FF6600',
  r: '#FF8C69',
  s: '#FF7F50',
  t: '#FF007F',
  u: '#FFD700',
  v: '#98FFB3',
  w: '#87CEFF',
  x: '#40E0D0',
};

/**
 * Expande uma string RLE do Lumikit (ex.: `"A5X10B"`) em cadeia de caracteres de pixels.
 *
 * @param encoded - Payload RLE bruto (`on` ou `off`) retornado por `edmx_get_icons`.
 * @returns Sequência expandida (até 1024 pixels).
 */
export function decodeLumikitIconRle(encoded: string): string {
  if (!encoded) return '';
  const output: string[] = [];
  let cursor = 0;
  while (cursor < encoded.length && output.length < MAX_RLE_RUN) {
    const token = encoded.charAt(cursor);
    cursor += 1;
    let digits = '';
    while (cursor < encoded.length) {
      const nextChar = encoded.charAt(cursor);
      if (nextChar < '0' || nextChar > '9') break;
      digits += nextChar;
      cursor += 1;
    }
    const repeat = Math.min(digits ? Number.parseInt(digits, 10) : 1, MAX_RLE_RUN);
    for (let step = 0; step < repeat && output.length < MAX_RLE_RUN; step += 1) {
      output.push(token);
    }
  }
  return output.join('');
}

/**
 * Verifica se o bitmap decodificado contém pelo menos um pixel diferente da cor transparente (primeiro pixel).
 *
 * @param pixels - String expandida por `decodeLumikitIconRle`.
 * @returns `true` quando há conteúdo visível a desenhar.
 */
export function hasLumikitIconPixels(pixels: string): boolean {
  if (pixels.length === 0) return false;
  const transparent = pixels.charAt(0);
  for (let index = 1; index < pixels.length; index += 1) {
    if (pixels.charAt(index) !== transparent) return true;
  }
  return false;
}

/**
 * Converte a cadeia de pixels decodificada em buffer RGBA (`Uint8ClampedArray`) de 32×32×4 bytes.
 *
 * @param pixels - String expandida por `decodeLumikitIconRle`.
 * @returns Buffer RGBA pronto para `ImageData`.
 */
export function buildLumikitIconRgba(pixels: string): Uint8ClampedArray {
  const totalPixels = LUMIKIT_ICON_SIZE * LUMIKIT_ICON_SIZE;
  const buffer = new Uint8ClampedArray(totalPixels * 4);
  if (pixels.length === 0) return buffer;
  const transparent = pixels.charAt(0);
  for (let index = 0; index < totalPixels; index += 1) {
    const token = pixels.charAt(index);
    if (!token || token === transparent) continue;
    const hex = LUMIKIT_VCOLORS[token] ?? FALLBACK_COLOR;
    const offset = index * 4;
    buffer[offset] = Number.parseInt(hex.slice(1, 3), 16);
    buffer[offset + 1] = Number.parseInt(hex.slice(3, 5), 16);
    buffer[offset + 2] = Number.parseInt(hex.slice(5, 7), 16);
    buffer[offset + 3] = 255;
  }
  return buffer;
}
