/**
 * @module slices/trash/daemon/routes/trash-router
 * @description Roteador REST para gerenciamento da Lixeira recuperável (`/api/trash/*`).
 */

import { resolve } from 'node:path';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';
import { jsonResponse } from '../../../../apps/daemon/src/api/context';
import { TrashRepository } from '../trash-repository';

const HTTP_METHOD = {
  GET: 'GET',
  POST: 'POST',
  DELETE: 'DELETE',
} as const;

const TRASH_ROUTES = {
  ROOT: '/api/trash',
  EMPTY: '/api/trash/empty',
  ITEM_PREFIX: '/api/trash/',
  RESTORE_SUFFIX: '/restore',
} as const;

const repositoryCache = new Map<string, TrashRepository>();

function resolveTrashRepository(context: ApiContext): TrashRepository {
  const dataDir = resolve(context.mediaRepo.getMediaDirectory(), '..', '..');
  const existing = repositoryCache.get(dataDir);
  if (existing) return existing;
  const created = new TrashRepository(dataDir);
  repositoryCache.set(dataDir, created);
  return created;
}

function handleRestoreTrashItem(trashRepo: TrashRepository, context: ApiContext, pathname: string): Response {
  const rawId = pathname.slice(TRASH_ROUTES.ITEM_PREFIX.length, -TRASH_ROUTES.RESTORE_SUFFIX.length);
  const itemId = decodeURIComponent(rawId);
  try {
    const restored = trashRepo.restore(itemId);
    if (!restored) return jsonResponse({ ok: false, error: 'Item não encontrado na lixeira.' }, 404);
    if (restored.kind === 'MEDIA') context.mediaRepo.scanMediaDirectory(true);
    return jsonResponse({ ok: true, data: restored });
  } catch (error) {
    return jsonResponse(
      { ok: false, error: error instanceof Error ? error.message : 'Falha ao restaurar item da lixeira.' },
      400,
    );
  }
}

function handleDeleteTrashItem(trashRepo: TrashRepository, pathname: string): Response {
  const itemId = decodeURIComponent(pathname.slice(TRASH_ROUTES.ITEM_PREFIX.length));
  const removed = trashRepo.removePermanently(itemId);
  if (!removed) return jsonResponse({ ok: false, error: 'Item não encontrado na lixeira.' }, 404);
  return jsonResponse({ ok: true, data: { deletedId: itemId } });
}

/**
 * Processa requisições HTTP direcionadas às rotas da lixeira (`/api/trash/*`).
 *
 * @param request - Requisição HTTP recebida pelo servidor Bun.
 * @param targetUrl - URL normalizada da requisição.
 * @param context - Contexto global de dependências do daemon.
 * @returns Resposta HTTP ou `null` se a rota não pertencer à fatia.
 */
export async function handleTrashRoutes(
  request: Request,
  targetUrl: URL,
  context: ApiContext,
): Promise<Response | null> {
  const { pathname } = targetUrl;
  if (pathname !== TRASH_ROUTES.ROOT && !pathname.startsWith(TRASH_ROUTES.ITEM_PREFIX)) return null;

  const trashRepo = resolveTrashRepository(context);
  if (pathname === TRASH_ROUTES.ROOT && request.method === HTTP_METHOD.GET) {
    return jsonResponse({ ok: true, data: trashRepo.list() });
  }
  if (pathname === TRASH_ROUTES.EMPTY && request.method === HTTP_METHOD.POST) {
    return jsonResponse({ ok: true, data: { removedCount: trashRepo.empty() } });
  }
  if (pathname.endsWith(TRASH_ROUTES.RESTORE_SUFFIX) && request.method === HTTP_METHOD.POST) {
    return handleRestoreTrashItem(trashRepo, context, pathname);
  }
  if (request.method === HTTP_METHOD.DELETE) {
    return handleDeleteTrashItem(trashRepo, pathname);
  }
  return null;
}
