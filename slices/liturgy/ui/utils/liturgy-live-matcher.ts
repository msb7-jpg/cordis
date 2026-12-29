/**
 * @module slices/liturgy/ui/utils/liturgy-live-matcher
 * @description Resolve qual item do roteiro litúrgico corresponde ao conteúdo atualmente projetado no telão.
 */

import type { ScreenState } from '@cordis/core';
import type { LiturgyItem } from '../../contracts/liturgy-schema';

const STAGE_COUNTDOWN_ITEM_ID = 'stage_countdown' as const;

function matchesLiveScreenState(state: ScreenState, item: LiturgyItem): boolean {
  if (state.activeItemId && state.activeItemId === item.id) return true;
  switch (item.type) {
    case 'SONG':
      return state.mode === 'SONG' && state.activeItemId === item.songId;
    case 'BIBLE':
      return state.mode === 'BIBLE' && state.activeItemId === `bible_${item.reference}`;
    case 'PPTX':
      return state.mode === 'PPTX' && state.activeItemId === item.fileSrc;
    case 'COUNTDOWN':
      return (
        state.mode === 'COUNTDOWN' &&
        state.activeItemId === STAGE_COUNTDOWN_ITEM_ID &&
        state.foreground.title === item.title
      );
    case 'TEXT':
    case 'MEDIA':
      return false;
  }
}

/**
 * Calcula a chave natural do estado ao vivo para desambiguar itens duplicados no roteiro.
 *
 * @param state - Estado atual da máquina de projeção (`ScreenState`).
 * @returns Chave natural do item ativo ou `null` quando indisponível.
 */
export function resolveLiveNaturalKey(state: ScreenState): string | null {
  if (!state.activeItemId) return null;
  if (state.mode === 'COUNTDOWN' && state.activeItemId === STAGE_COUNTDOWN_ITEM_ID) {
    return `COUNTDOWN:${state.foreground.title}`;
  }
  return `${state.mode}:${state.activeItemId}`;
}

/**
 * Calcula a chave natural de um item do roteiro litúrgico.
 *
 * @param item - Item do roteiro litúrgico.
 * @returns Chave natural compatível com `resolveLiveNaturalKey`.
 */
export function resolveItemNaturalKey(item: LiturgyItem): string {
  switch (item.type) {
    case 'SONG':
      return `SONG:${item.songId}`;
    case 'BIBLE':
      return `BIBLE:bible_${item.reference}`;
    case 'PPTX':
      return `PPTX:${item.fileSrc}`;
    case 'COUNTDOWN':
      return `COUNTDOWN:${item.title}`;
    case 'TEXT':
    case 'MEDIA':
      return `${item.type}:${item.id}`;
  }
}

/**
 * Identifica o ID do item do roteiro que está atualmente ao vivo.
 *
 * Prioriza:
 * 1. Correspondência exata por `state.activeItemId === item.id`.
 * 2. `preferredItemId` quando informado e ainda compatível com o estado atual (preserva a ordem em itens duplicados).
 * 3. Primeira ocorrência compatível no roteiro.
 *
 * @param state - Estado atual da máquina de projeção (`ScreenState`).
 * @param items - Itens do roteiro litúrgico carregado.
 * @param preferredItemId - ID do último item explicitamente projetado na lista (opcional).
 * @returns ID do item ao vivo, ou `null` caso nenhum item corresponda.
 */
export function resolveLiveLiturgyItemId(
  state: ScreenState,
  items: readonly LiturgyItem[],
  preferredItemId?: string | null,
): string | null {
  if (state.activeItemId) {
    const exactMatch = items.find(item => item.id === state.activeItemId);
    if (exactMatch) return exactMatch.id;
  }

  if (preferredItemId) {
    const preferredItem = items.find(item => item.id === preferredItemId);
    if (preferredItem && matchesLiveScreenState(state, preferredItem)) {
      return preferredItem.id;
    }
  }

  const fallbackMatch = items.find(item => matchesLiveScreenState(state, item));
  return fallbackMatch?.id ?? null;
}
