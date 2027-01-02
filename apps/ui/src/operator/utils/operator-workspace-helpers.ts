/**
 * @module ui/operator/hooks/operator-workspace-helpers
 * @description Construtores puros de itens de Workspace (PPTX, Texto) e resolução de comando `PRESENT_ITEM`.
 */

import type { ActionCommand, SlideItem } from '@cordis/core';
import { parseNoteContentToSlides } from '@slices/liturgy/contracts/note-slide-helpers';
import type { LiturgyFile, LiturgyItem } from '@slices/liturgy/contracts/liturgy-schema';
import { runAfterDuplicateConfirm } from '@slices/liturgy/ui/utils/liturgy-duplicate-guard';
import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';
import { bibleService } from '@slices/bible/ui/services/bible-service';
import { queryClient } from '@ui/core/query/query-client';
import { liturgyKeys } from '@slices/liturgy/ui/queries/liturgy-query-keys';
import type { PptxPresentation } from '@slices/pptx/contracts/pptx-contracts';
import type { Song } from '@slices/songs/contracts/song-contracts';
import { songsService } from '@slices/songs/ui/services/songs-service';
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
  if (item.type === 'SONG') {
    return currentSong
      ? buildSongPresentCommand(currentSong, focusedIndex, item.backgroundOverride, item.backgroundOverrideType)
      : null;
  }
  if (item.type === 'BIBLE') return item.lookup ? buildBiblePresentCommand(item.lookup, focusedIndex) : null;
  if (item.type === 'TEXT') return buildTextNotePresentCommand(item, focusedIndex);
  return buildPptxPresentCommand(item, focusedIndex);
}

/**
 * Monta um novo item litúrgico do tipo `BIBLE` preservando versão principal e 2ª tradução opcional.
 *
 * @param reference - Referência bíblica formatada (ex.: `João 3:16` ou `Jó 3:1-5`).
 * @param version - Código da versão principal.
 * @param dualVersion - Código opcional da 2ª tradução.
 * @returns Item litúrgico validável pelo schema de roteiro.
 */
export function buildBibleLiturgyItem(
  reference: string,
  version: string,
  dualVersion?: string,
): Extract<LiturgyItem, { type: 'BIBLE' }> {
  return {
    id: `item-bible-${Date.now()}`,
    type: 'BIBLE',
    title: `Leitura: ${reference}`,
    reference,
    version,
    dualVersion: dualVersion || undefined,
  };
}

/**
 * Carrega uma leitura bíblica a partir de um item do roteiro e aplica versão dupla opcional.
 *
 * @param item - Item litúrgico do tipo `BIBLE`.
 * @param onLoaded - Callback invocado com o lookup resolvido e a `dualVersion` normalizada.
 */
export function loadLiturgyBibleItem(
  item: Extract<LiturgyItem, { type: 'BIBLE' }>,
  onLoaded: (lookup: BibleLookupResponse, dualVersion: string | null) => void,
): void {
  void bibleService
    .lookup(item.reference, item.version || 'ACF', undefined, item.dualVersion)
    .then(lookup => {
      if (lookup) onLoaded(lookup, item.dualVersion || null);
    })
    .catch(() => undefined);
}

/**
 * Adiciona uma referência bíblica ao roteiro usando confirmação em caso de duplicata.
 *
 * @param item - Item bíblico montado para inserção.
 * @param mutate - Mutação de adição ao roteiro.
 */
export function addBibleLiturgyItemWithConfirm(
  item: Extract<LiturgyItem, { type: 'BIBLE' }>,
  mutate: (vars: { item: Extract<LiturgyItem, { type: 'BIBLE' }> }) => void,
): void {
  const currentItems = queryClient.getQueryData<LiturgyFile>(liturgyKeys.current())?.items ?? [];
  runAfterDuplicateConfirm(currentItems, item, () => mutate({ item }));
}

/**
 * Recarrega a leitura bíblica ativa aplicando uma nova `dualVersion`.
 *
 * @param currentBible - Passagem bíblica ativa no Workspace (ou null).
 * @param nextDualVersion - Código da 2ª tradução ou null para desativar.
 * @returns Novo lookup resolvido ou null quando não há passagem ativa.
 */
export async function reloadBibleWithDualVersion(
  currentBible: BibleLookupResponse | null,
  nextDualVersion: string | null,
): Promise<BibleLookupResponse | null> {
  if (!currentBible) return null;
  return bibleService.lookup(currentBible.reference, currentBible.version, undefined, nextDualVersion || undefined);
}

/**
 * Resolve o objeto completo de um louvor usando cache local ou consulta HTTP ao daemon.
 *
 * @param songId - Identificador do louvor a projetar.
 * @param currentSong - Louvor atualmente carregado no Workspace (quando houver).
 * @returns Louvor pronto para projeção ou null se não encontrado.
 */
export async function resolveSongForProjection(
  songId: string,
  currentSong: Song | null | undefined,
): Promise<Song | null> {
  if (currentSong?.id === songId) return currentSong;
  return songsService.getById(songId).catch(() => null);
}
