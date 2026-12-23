/**
 * @module slices/liturgy/contracts/note-slide-helpers
 * @description Funções puras para dividir anotações e textos livres em múltiplos slides usando linhas em branco.
 */

import type { SlideItem } from '@cordis/core';

/**
 * Categorias suportadas para itens `TEXT` (anotações de culto e avisos).
 */
export type TextNoteCategory = 'ANNOUNCEMENT' | 'PASTORAL_NOTE' | 'ALERT' | 'FREE_TEXT';

/**
 * Rótulos canônicos em português para categorias de anotação de culto.
 */
export const TEXT_NOTE_CATEGORY_LABELS: Readonly<Record<TextNoteCategory, string>> = {
  PASTORAL_NOTE: 'Nota Pastoral',
  ANNOUNCEMENT: 'Aviso Geral',
  ALERT: 'Urgência',
  FREE_TEXT: 'Texto Livre',
};

/**
 * Converte linhas de texto em slides separados sempre que houver uma linha em branco.
 *
 * @param lines - Vetor de linhas brutas da anotação ou aviso.
 * @param reference - Referência opcional exibida nos slides resultantes.
 * @returns Lista de `SlideItem` pronta para projeção `mode: 'TEXT'`.
 */
export function parseNoteContentToSlides(lines: string[], reference?: string): SlideItem[] {
  const blocks: string[][] = [];
  let currentBlock: string[] = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (trimmed.length === 0) {
      if (currentBlock.length > 0) {
        blocks.push(currentBlock);
        currentBlock = [];
      }
      continue;
    }
    currentBlock.push(trimmed);
  }

  if (currentBlock.length > 0) {
    blocks.push(currentBlock);
  }

  return blocks.map(content => ({
    content,
    reference,
  }));
}

/**
 * Normaliza texto livre de um textarea preservando separadores de slide (linhas em branco).
 *
 * @param rawText - Texto digitado pelo operador.
 * @returns Vetor de linhas pronto para persistência em `HItemText.content`.
 */
export function normalizeNoteLines(rawText: string): string[] {
  const rawLines = rawText.replace(/\r\n/g, '\n').split('\n');
  const normalized: string[] = [];

  for (const line of rawLines) {
    const trimmed = line.trim();
    if (trimmed.length === 0) {
      if (normalized.length > 0 && normalized[normalized.length - 1] !== '') {
        normalized.push('');
      }
      continue;
    }
    normalized.push(trimmed);
  }

  while (normalized.length > 0 && normalized[normalized.length - 1] === '') {
    normalized.pop();
  }

  return normalized;
}
