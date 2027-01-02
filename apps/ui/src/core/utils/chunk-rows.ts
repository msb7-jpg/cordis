/**
 * @module ui/core/utils/chunk-rows
 * @description Utilitário puro para agrupar itens lineares em linhas de tamanho fixo para grades virtualizadas.
 */

/**
 * Agrupa um array plano em fatias de tamanho `columns`.
 *
 * @param items - Lista ordenada de itens.
 * @param columns - Quantidade máxima de itens por linha (mínimo `1`).
 * @returns Matriz de linhas pronta para renderização virtualizada.
 */
export function chunkIntoRows<TItem>(items: readonly TItem[], columns: number): TItem[][] {
  const safeColumns = Math.max(1, Math.floor(columns));
  const rows: TItem[][] = [];
  for (let index = 0; index < items.length; index += safeColumns) {
    rows.push(items.slice(index, index + safeColumns));
  }
  return rows;
}
