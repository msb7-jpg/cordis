/**
 * @module slices/media/daemon/routes/media-mutation-handlers
 * @description Manipuladores REST de mutação para catálogo de mídias, escopos de fundo isolados, playlists e ações no SO.
 */

import { existsSync, readdirSync, statSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { createLogger } from '@cordis/core';
import { jsonResponse, type ApiContext } from '../../../../apps/daemon/src/api/context';
import { openFolderInOs, revealFileInOs } from '../../../../apps/daemon/src/utils/os-explorer';
import {
  AudioPlaylistSchema,
  AudioTrackSchema,
  MediaScopeSchema,
  MediaTypeSchema,
  type BackgroundMediaScope,
  type MediaItem,
  type MediaScope,
  type MediaType,
} from '../../contracts/media-contracts';
import { resolveSafeMediaPath } from '../media-fs-helpers';

const logger = createLogger('media-mutations');

function collectFilesRecursively(dirPath: string): string[] {
  if (!existsSync(dirPath)) return [];
  const results: string[] = [];
  for (const entry of readdirSync(dirPath)) {
    const fullPath = join(dirPath, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      results.push(...collectFilesRecursively(fullPath));
    } else if (stat.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

/**
 * Copia um item de mídia para a lixeira antes da exclusão física.
 *
 * @param context - Contexto da API contendo `trashRepo`.
 * @param item - Item de mídia a respaldar.
 */
export function backupMediaItemToTrash(context: ApiContext, item: MediaItem): void {
  if (!context.trashRepo) return;
  context.trashRepo.recordDeletedMedia(item.path, {
    name: item.name,
    kind: 'MEDIA',
    metadata: { mediaType: item.type, scope: item.scope, mediaId: item.id },
  });
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

/**
 * Normaliza e valida um parâmetro de categoria de mídia.
 *
 * @param rawValue - Valor textual recebido por query string ou payload JSON.
 * @returns Categoria tipada ou undefined quando ausente ou inválida.
 */
export function parseMediaCategory(rawValue: unknown): MediaType | undefined {
  if (typeof rawValue !== 'string' || !rawValue.trim()) return undefined;
  const parsed = MediaTypeSchema.safeParse(rawValue.toUpperCase());
  return parsed.success ? parsed.data : undefined;
}

/**
 * Normaliza e valida um parâmetro de escopo lógico de mídia (`MEDIA`, `WORSHIP_BG`, `BIBLE_BG`).
 *
 * @param rawValue - Valor textual recebido por query string ou payload JSON.
 * @returns Escopo tipado ou undefined quando ausente ou inválido.
 */
export function parseMediaScope(rawValue: unknown): MediaScope | undefined {
  if (typeof rawValue !== 'string' || !rawValue.trim()) return undefined;
  const parsed = MediaScopeSchema.safeParse(rawValue.toUpperCase());
  return parsed.success ? parsed.data : undefined;
}

/**
 * Cadastra ou atualiza uma playlist de áudio.
 *
 * @param request - Requisição HTTP com JSON da playlist.
 * @param _targetUrl - URL da requisição.
 * @param context - Contexto da API.
 * @returns Resposta HTTP.
 */
export async function handleUpsertPlaylist(request: Request, _targetUrl: URL, context: ApiContext): Promise<Response> {
  try {
    const validatedPlaylist = AudioPlaylistSchema.parse(await request.json());
    context.mediaRepo.upsertPlaylist(validatedPlaylist);
    return jsonResponse({ ok: true, data: validatedPlaylist, message: 'Playlist salva com sucesso.' });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Dados da playlist inválidos') }, 400);
  }
}

/**
 * Adiciona uma nova faixa de áudio a uma playlist existente.
 *
 * @param request - Requisição HTTP com JSON da faixa.
 * @param playlistId - Identificador da playlist destino.
 * @param context - Contexto da API.
 * @returns Resposta HTTP.
 */
export async function handleAddPlaylistTrack(
  request: Request,
  playlistId: string,
  context: ApiContext,
): Promise<Response> {
  try {
    const validatedTrack = AudioTrackSchema.parse(await request.json());
    const updatedPlaylist = context.mediaRepo.addTrackToPlaylist(playlistId, validatedTrack);
    return jsonResponse({ ok: true, data: updatedPlaylist, message: 'Faixa adicionada à playlist.' });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha ao adicionar faixa') }, 400);
  }
}

async function uploadMultipartMedia(request: Request, targetUrl: URL, context: ApiContext): Promise<Response> {
  const formData = await request.formData();
  const uploadedFile = formData.get('file');
  if (!uploadedFile || typeof uploadedFile === 'string') {
    return jsonResponse({ ok: false, error: 'Arquivo não fornecido no formulário' }, 400);
  }
  const formFolder = formData.get('folder');
  const savedItem = context.mediaRepo.saveUploadedMedia(
    uploadedFile.name,
    new Uint8Array(await uploadedFile.arrayBuffer()),
    typeof formFolder === 'string' ? formFolder : targetUrl.searchParams.get('folder') || '',
    parseMediaCategory(formData.get('type')) ?? parseMediaCategory(targetUrl.searchParams.get('type')),
    parseMediaScope(formData.get('scope')) ?? parseMediaScope(targetUrl.searchParams.get('scope')) ?? 'MEDIA',
  );
  return jsonResponse({ ok: true, data: savedItem });
}

async function uploadBase64Media(request: Request, targetUrl: URL, context: ApiContext): Promise<Response> {
  const payload = (await request.json()) as {
    filename?: string;
    base64Data?: string;
    folder?: string;
    type?: string;
    scope?: string;
  };
  if (!payload.filename || !payload.base64Data) {
    return jsonResponse({ ok: false, error: 'Campos filename e base64Data são obrigatórios' }, 400);
  }
  const cleanBase64 = payload.base64Data.includes(',') ? payload.base64Data.split(',')[1] || '' : payload.base64Data;
  const savedItem = context.mediaRepo.saveUploadedMedia(
    payload.filename,
    new Uint8Array(Buffer.from(cleanBase64, 'base64')),
    payload.folder ?? (targetUrl.searchParams.get('folder') || ''),
    parseMediaCategory(payload.type) ?? parseMediaCategory(targetUrl.searchParams.get('type')),
    parseMediaScope(payload.scope) ?? parseMediaScope(targetUrl.searchParams.get('scope')) ?? 'MEDIA',
  );
  return jsonResponse({ ok: true, data: savedItem });
}

/**
 * Processa upload de mídia via multipart FormData ou payload JSON Base64.
 *
 * @param request - Requisição HTTP.
 * @param targetUrl - URL com parâmetros opcionais `folder`, `type` e `scope`.
 * @param context - Contexto da API.
 * @returns Resposta HTTP com item criado.
 */
export async function handleUploadMedia(request: Request, targetUrl: URL, context: ApiContext): Promise<Response> {
  try {
    const contentType = request.headers.get('content-type') || '';
    if (contentType.includes('multipart/form-data')) {
      return await uploadMultipartMedia(request, targetUrl, context);
    }
    return await uploadBase64Media(request, targetUrl, context);
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha no upload de mídia') }, 400);
  }
}

/**
 * Copia uma imagem ou vídeo de culto para uma biblioteca isolada de fundo (`WORSHIP_BG` ou `BIBLE_BG`).
 *
 * @param request - Requisição HTTP com `itemId` e `targetScope`.
 * @param _targetUrl - URL da requisição.
 * @param context - Contexto da API.
 * @returns Resposta HTTP com o item copiado.
 */
export async function handleCopyMediaToScope(
  request: Request,
  _targetUrl: URL,
  context: ApiContext,
): Promise<Response> {
  try {
    const body = (await request.json()) as { itemId?: string; targetScope?: string };
    const scope = parseMediaScope(body.targetScope);
    if (!body.itemId || !scope || scope === 'MEDIA') {
      return jsonResponse({ ok: false, error: 'itemId e targetScope (WORSHIP_BG ou BIBLE_BG) são obrigatórios' }, 400);
    }
    const copied = context.mediaRepo.copyMediaToScope(body.itemId, scope as BackgroundMediaScope);
    if (!copied) return jsonResponse({ ok: false, error: 'Mídia de origem não encontrada' }, 404);
    return jsonResponse({ ok: true, data: copied });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha ao copiar mídia para fundos') }, 400);
  }
}

/**
 * Cria uma nova subpasta isolada para a categoria informada.
 *
 * @param request - Requisição HTTP.
 * @param _targetUrl - URL da requisição.
 * @param context - Contexto da API.
 * @returns Resposta HTTP.
 */
export async function handleCreateMediaFolder(
  request: Request,
  _targetUrl: URL,
  context: ApiContext,
): Promise<Response> {
  try {
    const body = (await request.json()) as { path?: string; type?: string };
    if (!body.path) return jsonResponse({ ok: false, error: 'Caminho da pasta obrigatório' }, 400);
    const created = context.mediaRepo.createFolder(body.path, parseMediaCategory(body.type) ?? 'IMAGE');
    return jsonResponse({ ok: true, data: { path: created } });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha ao criar pasta') }, 400);
  }
}

/**
 * Remove uma subpasta isolada de mídia.
 *
 * @param _request - Requisição HTTP.
 * @param targetUrl - URL com parâmetros `path` e `type`.
 * @param context - Contexto da API.
 * @returns Resposta HTTP.
 */
export function handleDeleteMediaFolder(_request: Request, targetUrl: URL, context: ApiContext): Response {
  try {
    const folderPath = targetUrl.searchParams.get('path') || '';
    const category = parseMediaCategory(targetUrl.searchParams.get('type')) ?? 'IMAGE';
    const categoryRoot = resolve(context.mediaRepo.getMediaDirectory(category));
    const targetDir = resolveSafeMediaPath(categoryRoot, folderPath);
    if (context.trashRepo && targetDir !== categoryRoot && existsSync(targetDir)) {
      for (const filePath of collectFilesRecursively(targetDir)) {
        context.trashRepo.recordDeletedMedia(filePath, {
          name: basename(filePath),
          kind: 'MEDIA',
          metadata: { mediaType: category, scope: 'MEDIA', folder: folderPath },
        });
      }
    }
    const deleted = context.mediaRepo.deleteFolder(folderPath, category);
    return jsonResponse({ ok: deleted, data: { path: folderPath } }, deleted ? 200 : 404);
  } catch (error: unknown) {
    logger.error({ error }, 'Falha ao mover pasta de mídia para a lixeira');
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha ao remover pasta') }, 400);
  }
}

/**
 * Renomeia um item de mídia ou uma subpasta.
 *
 * @param request - Requisição HTTP.
 * @param _targetUrl - URL da requisição.
 * @param context - Contexto da API.
 * @returns Resposta HTTP.
 */
export async function handleRenameMedia(request: Request, _targetUrl: URL, context: ApiContext): Promise<Response> {
  try {
    const body = (await request.json()) as { itemId?: string; folderPath?: string; newName?: string; type?: string };
    if (!body.newName) return jsonResponse({ ok: false, error: 'Novo nome obrigatório' }, 400);
    if (body.itemId) {
      const updated = context.mediaRepo.renameMediaItem(body.itemId, body.newName);
      if (!updated) return jsonResponse({ ok: false, error: 'Mídia não encontrada' }, 404);
      return jsonResponse({ ok: true, data: updated });
    }
    if (body.folderPath) {
      const renamedPath = context.mediaRepo.renameFolder(
        body.folderPath,
        body.newName,
        parseMediaCategory(body.type) ?? 'IMAGE',
      );
      return jsonResponse({ ok: true, data: { path: renamedPath } });
    }
    return jsonResponse({ ok: false, error: 'Informe itemId ou folderPath' }, 400);
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha ao renomear') }, 400);
  }
}

/**
 * Reescaneia diretórios de mídias e fundos em disco.
 *
 * @param request - Requisição HTTP.
 * @param targetUrl - URL da requisição.
 * @param context - Contexto da API.
 * @returns Resposta HTTP com catálogo atualizado.
 */
export async function handleRescanMedia(request: Request, targetUrl: URL, context: ApiContext): Promise<Response> {
  const body = (await request.json().catch(() => ({}))) as { type?: string; scope?: string };
  const category = parseMediaCategory(body.type ?? targetUrl.searchParams.get('type'));
  const scope = parseMediaScope(body.scope ?? targetUrl.searchParams.get('scope'));
  context.mediaRepo.scanMediaDirectory(true);
  return jsonResponse({
    ok: true,
    data: {
      items: context.mediaRepo.listMedia({ type: category, scope }),
      folders: context.mediaRepo.listFolders(category),
    },
  });
}

/**
 * Abre pasta local de mídias no explorador do sistema operacional com validação contra path traversal.
 *
 * @param request - Requisição HTTP.
 * @param _targetUrl - URL da requisição.
 * @param context - Contexto da API.
 * @returns Resposta HTTP.
 */
export async function handleOpenMediaFolder(request: Request, _targetUrl: URL, context: ApiContext): Promise<Response> {
  try {
    const body = (await request.json().catch(() => ({}))) as { folder?: string; type?: string; scope?: string };
    const scope = parseMediaScope(body.scope) ?? 'MEDIA';
    const baseDir = context.mediaRepo.getMediaDirectory(parseMediaCategory(body.type), scope);
    const targetDir = body.folder ? resolveSafeMediaPath(baseDir, body.folder) : baseDir;
    openFolderInOs(targetDir);
    return jsonResponse({ ok: true, data: { path: targetDir } });
  } catch (error: unknown) {
    const message = errorMessage(error, 'Falha ao abrir pasta local');
    const status = message.includes('fora do diretório') ? 400 : 500;
    return jsonResponse({ ok: false, error: message }, status);
  }
}

/**
 * Revela um arquivo de mídia no explorador do sistema operacional.
 *
 * @param request - Requisição HTTP.
 * @param _targetUrl - URL da requisição.
 * @param context - Contexto da API.
 * @returns Resposta HTTP.
 */
export async function handleRevealMediaFile(request: Request, _targetUrl: URL, context: ApiContext): Promise<Response> {
  try {
    const body = (await request.json()) as { itemId?: string };
    const item = body.itemId ? context.mediaRepo.getMediaById(body.itemId) : undefined;
    if (!item) return jsonResponse({ ok: false, error: 'Item de mídia não encontrado' }, 404);
    revealFileInOs(item.path);
    return jsonResponse({ ok: true, data: { path: item.path } });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha ao revelar arquivo') }, 500);
  }
}

/**
 * Move múltiplos itens de mídia para outra subpasta.
 *
 * @param request - Requisição HTTP.
 * @param _targetUrl - URL da requisição.
 * @param context - Contexto da API.
 * @returns Resposta HTTP.
 */
export async function handleMoveMedia(request: Request, _targetUrl: URL, context: ApiContext): Promise<Response> {
  try {
    const body = (await request.json()) as { itemIds?: string[]; targetFolder?: string };
    if (!Array.isArray(body.itemIds) || body.itemIds.length === 0) {
      return jsonResponse({ ok: false, error: 'itemIds obrigatório' }, 400);
    }
    return jsonResponse({ ok: true, data: context.mediaRepo.moveMediaItems(body.itemIds, body.targetFolder ?? '') });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha ao mover itens') }, 400);
  }
}

/**
 * Remove múltiplos itens de mídia em lote.
 *
 * @param request - Requisição HTTP.
 * @param _targetUrl - URL da requisição.
 * @param context - Contexto da API.
 * @returns Resposta HTTP.
 */
export async function handleDeleteMediaBatch(
  request: Request,
  _targetUrl: URL,
  context: ApiContext,
): Promise<Response> {
  try {
    const body = (await request.json()) as { itemIds?: string[] };
    if (!Array.isArray(body.itemIds) || body.itemIds.length === 0) {
      return jsonResponse({ ok: false, error: 'itemIds obrigatório' }, 400);
    }
    for (const itemId of body.itemIds) {
      const target = context.mediaRepo.getMediaById(itemId);
      if (target) backupMediaItemToTrash(context, target);
    }
    return jsonResponse({ ok: true, data: { deletedCount: context.mediaRepo.deleteMediaItems(body.itemIds) } });
  } catch (error: unknown) {
    logger.error({ error }, 'Falha ao mover lote de mídias para a lixeira');
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha na exclusão em lote') }, 400);
  }
}
