/**
 * @module ui/operator/components/operator-workspace-view-helpers
 * @description Helpers puros de identificação e resolução do painel ativo no Workspace central.
 */

import type { ScreenState } from '@cordis/core';
import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';
import type { WorkspaceItem } from '../utils/operator-projection-helpers';

/**
 * Compara o item ativo no Workspace com o identificador projetado na FSM.
 *
 * @param workspaceItem - Item carregado no Workspace.
 * @param activeItemId - Identificador ativo no `ScreenState`.
 * @returns `true` quando o item corresponde ao que está em exibição.
 */
function matchesWorkspaceItemId(workspaceItem: WorkspaceItem, activeItemId: string | null): boolean {
  if (workspaceItem.type === 'SONG') return activeItemId === workspaceItem.songId;
  if (workspaceItem.type === 'BIBLE') {
    return workspaceItem.lookup !== null && activeItemId === `bible_${workspaceItem.lookup.reference}`;
  }
  if (workspaceItem.type === 'TEXT') return activeItemId === workspaceItem.itemId;
  return !workspaceItem.deckId || activeItemId === workspaceItem.deckId;
}

/**
 * Indica se o item atual do Workspace está ao vivo no telão.
 *
 * @param workspaceItem - Item em foco no Workspace (ou `null`).
 * @param state - Estado global da FSM de projeção.
 * @returns `true` quando está ao vivo.
 */
export function isWorkspaceItemLive(workspaceItem: WorkspaceItem | null, state: ScreenState): boolean {
  if (!workspaceItem) return state.mode !== 'EMPTY';
  return state.mode === workspaceItem.type && matchesWorkspaceItemId(workspaceItem, state.activeItemId);
}

/**
 * Resolve os dados de apresentação PPTX quando o Workspace ou o telão exibem um deck.
 *
 * @param workspaceItem - Item carregado no Workspace.
 * @param state - Estado global da FSM de projeção.
 * @returns Dados normalizados de deck ou `null`.
 */
export function resolvePptxData(workspaceItem: WorkspaceItem | null, state: ScreenState) {
  if (workspaceItem?.type === 'PPTX') {
    return {
      slides: workspaceItem.slides,
      deckTitle: workspaceItem.title || 'Apresentação',
      pptxItem: workspaceItem,
    };
  }
  if (!workspaceItem && state.mode === 'PPTX' && state.foreground.slides?.length) {
    return {
      slides: state.foreground.slides,
      deckTitle: state.foreground.title || 'Apresentação',
      pptxItem: null,
    };
  }
  return null;
}

/**
 * Determina se o Workspace deve renderizar o painel bíblico e qual passagem carregar.
 *
 * @param workspaceItem - Item carregado no Workspace.
 * @param activeBible - Passagem bíblica atualmente selecionada.
 * @returns Flag de exibição e lookup alvo.
 */
export function resolveTargetBible(
  workspaceItem: WorkspaceItem | null,
  activeBible: BibleLookupResponse | null,
): { shouldShowExplorer: boolean; lookup: BibleLookupResponse | null } {
  if (workspaceItem?.type === 'BIBLE') return { shouldShowExplorer: true, lookup: workspaceItem.lookup };
  if (!workspaceItem && activeBible) return { shouldShowExplorer: true, lookup: activeBible };
  return { shouldShowExplorer: false, lookup: null };
}
