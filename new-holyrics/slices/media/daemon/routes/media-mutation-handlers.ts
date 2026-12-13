/**
 * @module slices/media/daemon/routes/media-mutation-handlers
 * @description Manipuladores REST de mutação para catálogo de mídias, pastas isoladas, playlists e ações no SO.
 */

import { join } from 'node:path';
import { jsonResponse, type ApiContext } from '../../../../apps/daemon/src/api/context';
import { openFolderInOs, revealFileInOs } from '../../../../apps/daemon/src/utils/os-explorer';
import {
  AudioPlaylistSchema,
  AudioTrackSchema,
  MediaTypeSchema,
  type MediaType,
} from '../../contracts/media-contracts';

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

/**
 * Processa upload de mídia via multipart FormData ou payload JSON Base64.
 *
 * @param request - Requisição HTTP.
 * @param targetUrl - URL com parâmetros opcionais `folder` e `type`.
 * @param context - Contexto da API.
 * @returns Resposta HTTP com item criado.
 */
export async function handleUploadMedia(request: Request, targetUrl: URL, context: ApiContext): Promise<Response> {
  try {
    const contentType = request.headers.get('content-type') || '';
    const queryFolder = targetUrl.searchParams.get('folder') || '';
    const queryType = parseMediaCategory(targetUrl.searchParams.get('type'));

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const uploadedFile = formData.get('file');
      const formFolderRaw = formData.get('folder');
      const formFolder = typeof formFolderRaw === 'string' ? formFolderRaw : queryFolder;
      const formCategory = parseMediaCategory(formData.get('type')) ?? queryType;
      if (!uploadedFile || typeof uploadedFile === 'string') {
        return jsonResponse({ ok: false, error: 'Arquivo não fornecido no formulário' }, 400);
      }
      const savedItem = context.mediaRepo.saveUploadedMedia(
        uploadedFile.name,
        new Uint8Array(await uploadedFile.arrayBuffer()),
        formFolder,
        formCategory,
      );
      return jsonResponse({ ok: true, data: savedItem });
    }

    const payload = (await request.json()) as {
      filename?: string;
      base64Data?: string;
      folder?: string;
      type?: string;
    };
    if (!payload.filename || !payload.base64Data) {
      return jsonResponse({ ok: false, error: 'Campos filename e base64Data são obrigatórios' }, 400);
    }
    const cleanBase64 = payload.base64Data.includes(',') ? payload.base64Data.split(',')[1] || '' : payload.base64Data;
    const savedItem = context.mediaRepo.saveUploadedMedia(
      payload.filename,
      new Uint8Array(Buffer.from(cleanBase64, 'base64')),
      payload.folder ?? queryFolder,
      parseMediaCategory(payload.type) ?? queryType,
    );
    return jsonResponse({ ok: true, data: savedItem });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha no upload de mídia') }, 400);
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
    const deleted = context.mediaRepo.deleteFolder(folderPath, category);
    return jsonResponse({ ok: deleted, data: { path: folderPath } }, deleted ? 200 : 404);
  } catch (error: unknown) {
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
 * Reescaneia diretórios de mídias em disco.
 *
 * @param request - Requisição HTTP.
 * @param targetUrl - URL da requisição.
 * @param context - Contexto da API.
 * @returns Resposta HTTP com catálogo e pastas atualizados.
 */
export async function handleRescanMedia(request: Request, targetUrl: URL, context: ApiContext): Promise<Response> {
  const body = (await request.json().catch(() => ({}))) as { type?: string };
  const category = parseMediaCategory(body.type ?? targetUrl.searchParams.get('type'));
  context.mediaRepo.scanMediaDirectory(true);
  return jsonResponse({
    ok: true,
    data: {
      items: context.mediaRepo.listMedia(category ? { type: category } : undefined),
      folders: context.mediaRepo.listFolders(category),
    },
  });
}

/**
 * Abre pasta local de mídias no explorador do sistema operacional.
 *
 * @param request - Requisição HTTP.
 * @param _targetUrl - URL da requisição.
 * @param context - Contexto da API.
 * @returns Resposta HTTP.
 */
export async function handleOpenMediaFolder(request: Request, _targetUrl: URL, context: ApiContext): Promise<Response> {
  try {
    const body = (await request.json().catch(() => ({}))) as { folder?: string; type?: string };
    const baseDir = context.mediaRepo.getMediaDirectory(parseMediaCategory(body.type));
    const targetDir = body.folder ? join(baseDir, body.folder) : baseDir;
    openFolderInOs(targetDir);
    return jsonResponse({ ok: true, data: { path: targetDir } });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha ao abrir pasta local') }, 500);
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
    return jsonResponse({ ok: true, data: { deletedCount: context.mediaRepo.deleteMediaItems(body.itemIds) } });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha na exclusão em lote') }, 400);
  }
}
