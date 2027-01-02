/**
 * @module slices/media/daemon/routes/media-router
 * @description Roteador REST modular para o catálogo de mídias, playlists de áudio e streaming local (`/api/media/*`).
 */

import { createLogger } from '@cordis/core';
import { jsonResponse, type ApiContext } from '../../../../apps/daemon/src/api/context';
import { handleMediaStreamRequest, handleMediaThumbRequest, handleMediaThumbUpload } from './media-stream-handlers';
import { handleGetPlayerState, handleSavePlayerState } from './media-player-state-handlers';
import {
  backupMediaItemToTrash,
  handleAddPlaylistTrack,
  handleCopyMediaToScope,
  handleCreateMediaFolder,
  handleDeleteMediaBatch,
  handleDeleteMediaFolder,
  handleMoveMedia,
  handleOpenMediaFolder,
  handleRenameMedia,
  handleRescanMedia,
  handleRevealMediaFile,
  handleUploadMedia,
  handleUpsertPlaylist,
  parseMediaCategory,
  parseMediaScope,
} from './media-mutation-handlers';

const logger = createLogger('media-router');

type HttpMethod = 'GET' | 'HEAD' | 'POST' | 'PUT' | 'DELETE';

const HTTP_METHOD_MAP: Record<string, HttpMethod> = {
  GET: 'GET',
  HEAD: 'HEAD',
  POST: 'POST',
  PUT: 'PUT',
  DELETE: 'DELETE',
};

type MediaRouteHandler = (request: Request, targetUrl: URL, context: ApiContext) => Promise<Response> | Response;

function handleListMedia(_request: Request, targetUrl: URL, context: ApiContext): Response {
  const filteredType = parseMediaCategory(targetUrl.searchParams.get('type'));
  const filteredScope = parseMediaScope(targetUrl.searchParams.get('scope'));
  const query = targetUrl.searchParams.get('q') || undefined;
  const folder = targetUrl.searchParams.get('folder')?.trim().toLowerCase() || undefined;
  let items = context.mediaRepo.listMedia({ type: filteredType, scope: filteredScope, query });
  if (folder) {
    items = items.filter(item => (item.folder ?? '').toLowerCase() === folder || (item.folder ?? '').toLowerCase().startsWith(`${folder}/`));
  }
  return jsonResponse({ ok: true, data: items, total: items.length });
}

const EXACT_ROUTES: Record<string, MediaRouteHandler> = {
  'GET /api/media': handleListMedia,
  'GET /api/media/player-state': handleGetPlayerState,
  'PUT /api/media/player-state': handleSavePlayerState,
  'GET /api/media/audio/playlists': (_req, _url, ctx) =>
    jsonResponse({ ok: true, data: ctx.mediaRepo.listPlaylists() }),
  'POST /api/media/audio/playlists': handleUpsertPlaylist,
  'POST /api/media/upload': handleUploadMedia,
  'POST /api/media/copy-to-scope': handleCopyMediaToScope,
  'GET /api/media/folders': (_req, url, ctx) =>
    jsonResponse({ ok: true, data: ctx.mediaRepo.listFolders(parseMediaCategory(url.searchParams.get('type'))) }),
  'POST /api/media/folders': handleCreateMediaFolder,
  'DELETE /api/media/folders': handleDeleteMediaFolder,
  'POST /api/media/rename': handleRenameMedia,
  'POST /api/media/rescan': handleRescanMedia,
  'POST /api/media/open-folder': handleOpenMediaFolder,
  'POST /api/media/reveal-file': handleRevealMediaFile,
  'POST /api/media/move': handleMoveMedia,
  'POST /api/media/delete-batch': handleDeleteMediaBatch,
};

function handleMediaThumbRoute(
  method: HttpMethod | undefined,
  pathname: string,
  request: Request,
  context: ApiContext,
): Promise<Response> | null {
  if (!pathname.startsWith('/api/media/thumb/')) {
    return null;
  }
  const mediaId = decodeURIComponent(pathname.replace('/api/media/thumb/', ''));
  if (method === 'GET') {
    const TINY_PARAM = 'tiny' as const;
    const rawSize = new URL(request.url).searchParams.get('size');
    const thumbSize = rawSize === TINY_PARAM ? 'tiny' : 'default';
    return handleMediaThumbRequest(mediaId, context, thumbSize);
  }
  if (method === 'POST') {
    return handleMediaThumbUpload(request, mediaId, context);
  }
  return null;
}

function handleDeleteSingleMedia(mediaId: string, context: ApiContext): Response {
  const target = context.mediaRepo.getMediaById(mediaId);
  if (!target) {
    return jsonResponse({ ok: false, error: 'Item de mídia não encontrado' }, 404);
  }
  try {
    backupMediaItemToTrash(context, target);
  } catch (error: unknown) {
    logger.error({ error, mediaId }, 'Falha ao respaldar mídia na lixeira antes da exclusão');
    return jsonResponse(
      { ok: false, error: error instanceof Error ? error.message : 'Falha ao mover mídia para a lixeira' },
      500,
    );
  }
  if (!context.mediaRepo.deleteMediaItem(mediaId)) {
    return jsonResponse({ ok: false, error: 'Item de mídia não encontrado' }, 404);
  }
  return jsonResponse({ ok: true, data: { deletedId: mediaId } });
}

function handleGetSingleMedia(mediaId: string, context: ApiContext): Response {
  const mediaItem = context.mediaRepo.getMediaById(mediaId);
  if (!mediaItem) return jsonResponse({ ok: false, error: 'Item de mídia não encontrado' }, 404);
  return jsonResponse({ ok: true, data: mediaItem });
}

async function handlePrefixMediaRoutes(
  method: HttpMethod | undefined,
  pathname: string,
  request: Request,
  context: ApiContext,
): Promise<Response | null> {
  if (pathname.startsWith('/api/media/audio/playlists/') && pathname.endsWith('/tracks') && method === 'POST') {
    const segments = pathname.split('/');
    const playlistId = segments[segments.length - 2];
    if (!playlistId) return jsonResponse({ ok: false, error: 'playlistId inválido' }, 400);
    return handleAddPlaylistTrack(request, playlistId, context);
  }

  const thumbResponse = handleMediaThumbRoute(method, pathname, request, context);
  if (thumbResponse) return thumbResponse;

  if (pathname.startsWith('/api/media/stream/') && (method === 'GET' || method === 'HEAD')) {
    const mediaId = decodeURIComponent(pathname.replace('/api/media/stream/', ''));
    return handleMediaStreamRequest(request, mediaId, context);
  }

  if (pathname.startsWith('/api/media/') && method === 'DELETE') {
    return handleDeleteSingleMedia(decodeURIComponent(pathname.replace('/api/media/', '')), context);
  }

  if (pathname.startsWith('/api/media/') && method === 'GET') {
    return handleGetSingleMedia(decodeURIComponent(pathname.replace('/api/media/', '')), context);
  }

  return null;
}

/**
 * Processa requisições HTTP direcionadas à fatia de mídias e áudio.
 *
 * @param request - Requisição HTTP recebida pelo servidor Bun.
 * @param targetUrl - Objeto URL contendo rota e query params.
 * @param context - Contexto global injetado da API.
 * @returns Response formatada ou null se a rota não corresponder a esta fatia.
 */
export async function handleMediaRoutes(
  request: Request,
  targetUrl: URL,
  context: ApiContext,
): Promise<Response | null> {
  const { pathname } = targetUrl;
  if (!pathname.startsWith('/api/media')) {
    return null;
  }

  const exactHandler = EXACT_ROUTES[`${request.method} ${pathname}`];
  if (exactHandler) {
    return exactHandler(request, targetUrl, context);
  }

  return handlePrefixMediaRoutes(HTTP_METHOD_MAP[request.method], pathname, request, context);
}
