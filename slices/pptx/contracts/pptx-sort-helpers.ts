/**
 * @module slices/pptx/contracts/pptx-sort-helpers
 * @description Comparadores puros de ordenação natural (`pt-BR`, insensível a caixa/acentos) para decks e pastas PPTX/PDF.
 */

import type { PptxPresentation } from './pptx-contracts';

const PT_BR_NATURAL_COLLATOR = new Intl.Collator('pt-BR', {
  sensitivity: 'base',
  numeric: true,
});

/**
 * Compara dois nomes ou caminhos de pasta em ordem alfabética natural `pt-BR`.
 *
 * @param first - Primeiro nome ou caminho.
 * @param second - Segundo nome ou caminho.
 * @returns Resultado de comparação compatível com `Array.prototype.sort`.
 */
export function comparePptxNames(first: string, second: string): number {
  const naturalDiff = PT_BR_NATURAL_COLLATOR.compare(first, second);
  if (naturalDiff !== 0) return naturalDiff;
  return first < second ? -1 : first > second ? 1 : 0;
}

/**
 * Compara duas apresentações PPTX/PDF de forma determinística (`title` → `filename` → `id`).
 *
 * @param first - Primeira apresentação.
 * @param second - Segunda apresentação.
 * @returns Resultado de comparação compatível com `Array.prototype.sort`.
 */
export function comparePptxDecks(first: PptxPresentation, second: PptxPresentation): number {
  const titleDiff = comparePptxNames(first.title, second.title);
  if (titleDiff !== 0) return titleDiff;
  const filenameDiff = comparePptxNames(first.filename, second.filename);
  if (filenameDiff !== 0) return filenameDiff;
  return first.id < second.id ? -1 : first.id > second.id ? 1 : 0;
}
