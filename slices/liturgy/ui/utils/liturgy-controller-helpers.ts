/**
 * @module slices/liturgy/ui/utils/liturgy-controller-helpers
 * @description Funções puras de apoio para reordenação e criação de itens no roteiro litúrgico.
 */

import type { LiturgyItem } from '../../contracts/liturgy-schema';

/**
 * Move um item de uma posição para outra em uma lista imutável do roteiro.
 *
 * @param items - Lista atual de itens do roteiro.
 * @param sourceIndex - Índice de origem do item.
 * @param targetIndex - Índice de destino do item.
 * @returns Nova lista reordenada ou `null` quando a movimentação não é válida.
 */
export function moveLiturgyItemByIndex(
  items: readonly LiturgyItem[],
  sourceIndex: number,
  targetIndex: number,
): LiturgyItem[] | null {
  if (sourceIndex === targetIndex || sourceIndex < 0 || sourceIndex >= items.length) {
    return null;
  }
  const nextItems = [...items];
  const [moved] = nextItems.splice(sourceIndex, 1);
  if (!moved) return null;
  nextItems.splice(targetIndex, 0, moved);
  return nextItems;
}

/**
 * Move um item em uma posição relativa (`-1` acima ou `+1` abaixo).
 *
 * @param items - Lista atual de itens do roteiro.
 * @param targetId - Identificador do item a mover.
 * @param delta - Deslocamento relativo (`-1` para subir, `+1` para descer).
 * @returns Nova lista reordenada ou `null` quando já está no limite.
 */
export function moveLiturgyItemRelative(
  items: readonly LiturgyItem[],
  targetId: string,
  delta: -1 | 1,
): LiturgyItem[] | null {
  const currentIndex = items.findIndex(entry => entry.id === targetId);
  const nextIndex = currentIndex + delta;
  if (currentIndex < 0 || nextIndex < 0 || nextIndex >= items.length) {
    return null;
  }
  return moveLiturgyItemByIndex(items, currentIndex, nextIndex);
}

/**
 * Insere um lote de itens em uma posição específica (ou ao final) do roteiro.
 *
 * @param items - Lista atual de itens do roteiro.
 * @param newItems - Itens a serem inseridos.
 * @param dropIndex - Posição opcional de inserção.
 * @returns Nova lista contendo os itens inseridos.
 */
export function insertLiturgyBatch(
  items: readonly LiturgyItem[],
  newItems: readonly LiturgyItem[],
  dropIndex?: number,
): LiturgyItem[] {
  const nextItems = [...items];
  const targetIndex =
    typeof dropIndex === 'number' && dropIndex >= 0 && dropIndex <= nextItems.length ? dropIndex : nextItems.length;
  nextItems.splice(targetIndex, 0, ...newItems);
  return nextItems;
}

/**
 * Cria um item de contagem regressiva padrão de 5 minutos para o roteiro.
 *
 * @returns Novo item de contagem regressiva de 300 segundos.
 */
export function createCountdownLiturgyItem(): LiturgyItem {
  return {
    id: `item-countdown-${Date.now()}`,
    type: 'COUNTDOWN',
    title: 'Contagem Regressiva (5 min)',
    targetDurationSeconds: 300,
    description: 'Início do culto',
  };
}
