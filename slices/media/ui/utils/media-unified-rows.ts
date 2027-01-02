/**
 * @module slices/media/ui/components/media-unified-rows
 * @description Agrupa pastas e arquivos em linhas unificadas de 2 colunas para virtualização sem espaços vazios.
 */

import type { MediaItem } from '../../contracts/media-contracts';

/** Célula unificada da grade virtualizada de mídias. */
export type MediaGridCell = { kind: 'folder'; folderPath: string } | { kind: 'media'; item: MediaItem };

/**
 * Agrupa pastas e itens de mídia em linhas de 2 colunas mantendo pastas primeiro sem deixar buracos vazios.
 *
 * @param folders - Pastas filhas visíveis no nível atual.
 * @param items - Itens de mídia filtrados no nível atual.
 * @returns Matriz de linhas com até 2 células por linha.
 */
export function buildUnifiedMediaRows(folders: string[], items: MediaItem[]): MediaGridCell[][] {
  const cells: MediaGridCell[] = [
    ...folders.map(folderPath => ({ kind: 'folder' as const, folderPath })),
    ...items.map(item => ({ kind: 'media' as const, item })),
  ];
  const rows: MediaGridCell[][] = [];
  for (let idx = 0; idx < cells.length; idx += 2) {
    rows.push(cells.slice(idx, idx + 2));
  }
  return rows;
}
