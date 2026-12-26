/**
 * @module slices/pptx/daemon/routes/pptx-trash-backup
 * @description Auxiliar para respaldar apresentações PPTX/PDF na Lixeira recuperável antes da exclusão.
 */

import { existsSync } from 'node:fs';
import { createLogger } from '@cordis/core';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';
import { jsonResponse } from '../../../../apps/daemon/src/api/context';
import type { PptxPresentation } from '../../contracts/pptx-contracts';
import type { PptxRepository } from '../pptx-repository';

const logger = createLogger('pptx-trash-backup');

const TRASH_DELETE_ROUTES = {
  FOLDERS: 'DELETE /api/pptx/folders',
  BATCH: 'POST /api/pptx/delete-batch',
} as const;

/**
 * Registra uma apresentação na lixeira (com arquivo físico quando existente).
 *
 * @param context - Contexto global contendo `trashRepo`.
 * @param deck - Apresentação prestes a ser excluída.
 */
function backupDeckToTrash(context: ApiContext, deck: PptxPresentation): void {
  if (!context.trashRepo) return;
  const metadata = { deck };
  if (deck.filePath && existsSync(deck.filePath)) {
    context.trashRepo.recordDeletedMedia(deck.filePath, {
      name: deck.title,
      kind: 'DECK',
      metadata,
    });
    return;
  }
  context.trashRepo.recordDeletedLogicalItem({
    name: deck.title,
    kind: 'DECK',
    metadata,
  });
}

function isDeckInFolder(deck: PptxPresentation, folderPath: string): boolean {
  return deck.folder === folderPath || Boolean(deck.folder && deck.folder.startsWith(`${folderPath}/`));
}

function backupFolderDecks(targetUrl: URL, context: ApiContext, pptxRepo: PptxRepository): Response | null {
  const folderPath = targetUrl.searchParams.get('path') || '';
  try {
    for (const deck of pptxRepo.listAll()) {
      if (isDeckInFolder(deck, folderPath)) {
        backupDeckToTrash(context, deck);
      }
    }
    return null;
  } catch (error: unknown) {
    logger.error({ error, folderPath }, 'Falha ao respaldar decks da pasta na lixeira');
    const message = error instanceof Error ? error.message : 'Falha ao mover decks para a lixeira';
    return jsonResponse({ ok: false, error: message }, 500);
  }
}

async function backupBatchDecks(
  request: Request,
  context: ApiContext,
  pptxRepo: PptxRepository,
): Promise<Response | null> {
  try {
    const body = (await request.clone().json()) as { ids?: string[] };
    const ids = Array.isArray(body.ids) ? body.ids : [];
    for (const deckId of ids) {
      const deck = pptxRepo.getById(deckId);
      if (deck) backupDeckToTrash(context, deck);
    }
    return null;
  } catch (error: unknown) {
    logger.error({ error }, 'Falha ao respaldar lote de decks na lixeira');
    const message = error instanceof Error ? error.message : 'Falha ao mover decks para a lixeira';
    return jsonResponse({ ok: false, error: message }, 500);
  }
}

/**
 * Executa backup preventivo na lixeira para rotas exatas de exclusão PPTX (`folders` e `delete-batch`).
 *
 * @param routeKey - Chave `"METHOD /path"` da rota atual.
 * @param request - Requisição HTTP recebida.
 * @param targetUrl - URL normalizada.
 * @param context - Contexto global da API.
 * @param pptxRepo - Repositório de apresentações.
 * @returns Resposta HTTP de erro caso o backup falhe, ou `null` para prosseguir.
 */
export async function backupPptxExactDelete(
  routeKey: string,
  request: Request,
  targetUrl: URL,
  context: ApiContext,
  pptxRepo: PptxRepository,
): Promise<Response | null> {
  if (routeKey === TRASH_DELETE_ROUTES.FOLDERS) {
    return backupFolderDecks(targetUrl, context, pptxRepo);
  }
  if (routeKey === TRASH_DELETE_ROUTES.BATCH) {
    return backupBatchDecks(request, context, pptxRepo);
  }
  return null;
}

/**
 * Executa backup preventivo na lixeira para exclusão de um único deck via `DELETE /api/pptx/:id`.
 *
 * @param deckId - Identificador do deck.
 * @param context - Contexto global da API.
 * @param pptxRepo - Repositório de apresentações.
 * @returns Resposta HTTP de erro caso o backup falhe, ou `null` para prosseguir.
 */
export function backupSingleDeckDelete(deckId: string, context: ApiContext, pptxRepo: PptxRepository): Response | null {
  const deck = pptxRepo.getById(deckId);
  if (!deck) return null;
  try {
    backupDeckToTrash(context, deck);
    return null;
  } catch (error: unknown) {
    logger.error({ error, deckId }, 'Falha ao respaldar deck na lixeira');
    const message = error instanceof Error ? error.message : 'Falha ao mover deck para a lixeira';
    return jsonResponse({ ok: false, error: message }, 500);
  }
}
