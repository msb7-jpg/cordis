/**
 * @module ui/operator/hooks/operator-workspace-helpers
 * @description Construtores puros de itens de Workspace (PPTX, Texto) e resolução de comando `PRESENT_ITEM`.
 */

import type { ActionCommand, SlideItem } from '@cordis/core';
import { parseNoteContentToSlides } from '@slices/liturgy/contracts/note-slide-helpers';
import type { LiturgyItem } from '@slices/liturgy/contracts/liturgy-schema';
import type { PptxPresentation } from '@slices/pptx/contracts/pptx-contracts';
import type { Song } from '@slices/songs/contracts/song-contracts';
import {
  buildBiblePresentCommand,
  buildPptxPresentCommand,
  buildSongPresentCommand,
  buildTextNotePresentCommand,
  convertPptxDeckSlides,
  type WorkspaceItem,
} from './operator-projection-helpers';

/**
 * Monta um item `TEXT` pronto para o Workspace central a partir de um `LiturgyItem`.
 *
 * @param item - Item litúrgico do tipo `TEXT`.
 * @returns Objeto `WorkspaceItem` com slides divididos.
 */
export function buildTextNoteWorkspaceItem(
  item: Extract<LiturgyItem, { type: 'TEXT' }>,
): Extract<WorkspaceItem, { type: 'TEXT' }> {
  return {
    type: 'TEXT',
    itemId: item.id,
    title: item.title,
    rawContent: item.content,
    slides: parseNoteContentToSlides(item.content),
    category: item.category,
  };
}

/**
 * Monta um item `PPTX` pronto para inspeção no Workspace central.
 *
 * @param deck - Apresentação PPTX completa ou objeto reduzido com slides.
 * @returns Objeto `WorkspaceItem` normalizado.
 */
export function buildPptxWorkspaceItem(
  deck: PptxPresentation | { id?: string; title?: string; slides: SlideItem[] },
): Extract<WorkspaceItem, { type: 'PPTX' }> {
  return {
    type: 'PPTX',
    deckId: deck.id,
    slides: convertPptxDeckSlides(deck),
    title: deck.title,
    renderEngine: 'renderEngine' in deck ? deck.renderEngine : undefined,
    renderWarning: 'renderWarning' in deck ? deck.renderWarning : undefined,
  };
}

/**
 * Resolve o comando `PRESENT_ITEM` correspondente ao item atualmente focado no Workspace.
 *
 * @param item - Item carregado no Workspace central.
 * @param currentSong - Música carregada quando `item.type === 'SONG'`.
 * @param focusedIndex - Índice focado dentro do item.
 * @returns Comando pronto para despacho na FSM ou null quando não há conteúdo válido.
 */
export function resolveWorkspacePresentCommand(
  item: WorkspaceItem | null,
  currentSong: Song | null | undefined,
  focusedIndex: number,
): ActionCommand | null {
  if (!item) return null;
  if (item.type === 'SONG') return currentSong ? buildSongPresentCommand(currentSong, focusedIndex) : null;
  if (item.type === 'BIBLE') return item.lookup ? buildBiblePresentCommand(item.lookup, focusedIndex) : null;
  if (item.type === 'TEXT') return buildTextNotePresentCommand(item, focusedIndex);
  return buildPptxPresentCommand(item, focusedIndex);
}
