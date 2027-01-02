/**
 * @module slices/media/daemon/routes/media-stream-handlers
 * @description Manipuladores de streaming HTTP com Range e geração de miniaturas em cache para mídias locais.
 */

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { jsonResponse, type ApiContext } from '../../../../apps/daemon/src/api/context';
import type { MediaType } from '../../contracts/media-contracts';

const DEFAULT_THUMB_CACHE_DIR = join(process.cwd(), '.cordis-cache', 'thumbs');
const ALLOWED_THUMB_MIME_PREFIXES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_THUMB_UPLOAD_BYTES = 512 * 1024;
const inflightThumbJobs = new Map<string, Promise<boolean>>();

function resolveThumbCacheDir(context: ApiContext): string {
  return context.thumbCacheDir ?? DEFAULT_THUMB_CACHE_DIR;
}

function sanitizeThumbId(mediaId: string): string {
  return mediaId.replace(/[^a-zA-Z0-9_-]/g, '_');
}

function runThumbCommand(cmd: string, args: string[]): Promise<boolean> {
  return new Promise(resolve => {
    try {
      const child = spawn(cmd, args, { stdio: 'ignore' });
      child.on('error', () => resolve(false));
      child.on('close', code => resolve(code === 0));
    } catch {
      resolve(false);
    }
  });
}

async function ensureThumbnail(
  mediaId: string,
  sourcePath: string,
  mediaType: MediaType,
  cacheDir: string,
  ffmpegBinary: string,
): Promise<string | null> {
  if (mediaType === 'VIDEO') {
    const sidecarPosterPath = sourcePath.replace(/\.[^.]+$/, '.jpg');
    if (sidecarPosterPath !== sourcePath && existsSync(sidecarPosterPath)) {
      return sidecarPosterPath;
    }
  }

  if (!existsSync(cacheDir)) {
    mkdirSync(cacheDir, { recursive: true });
  }
  const safeId = sanitizeThumbId(mediaId);
  const thumbPath = join(cacheDir, `${safeId}.jpg`);

  if (existsSync(thumbPath)) {
    const srcMtime = statSync(sourcePath).mtimeMs;
    const thumbMtime = statSync(thumbPath).mtimeMs;
    if (thumbMtime >= srcMtime) {
      return thumbPath;
    }
  }

  let job = inflightThumbJobs.get(safeId);
  if (!job) {
    job = (async () => {
      if (mediaType === 'IMAGE') {
        return runThumbCommand('convert', [
          `${sourcePath}[0]`,
          '-auto-orient',
          '-thumbnail',
          '480x270^',
          '-gravity',
          'center',
          '-extent',
          '480x270',
          '-strip',
          '-quality',
          '75',
          thumbPath,
        ]);
      }
      if (mediaType === 'VIDEO') {
        const buildFfmpegArgs = (seekSeconds: string) => [
          '-y',
          '-ss',
          seekSeconds,
          '-i',
          sourcePath,
          '-frames:v',
          '1',
          '-vf',
          'scale=480:-1',
          '-q:v',
          '5',
          thumbPath,
        ];
        const firstAttempt = await runThumbCommand(ffmpegBinary, buildFfmpegArgs('1'));
        if (firstAttempt && existsSync(thumbPath)) return true;
        return runThumbCommand(ffmpegBinary, buildFfmpegArgs('0'));
      }
      return false;
    })().finally(() => {
      inflightThumbJobs.delete(safeId);
    });
    inflightThumbJobs.set(safeId, job);
  }

  const succeeded = await job;
  return succeeded && existsSync(thumbPath) ? thumbPath : null;
}

/**
 * Armazena no cache do daemon uma miniatura gerada no cliente (fallback sem `ffmpeg`).
 *
 * @param request - Requisição HTTP POST contendo os bytes da imagem.
 * @param mediaId - Identificador da mídia associada.
 * @param context - Contexto de dependências do daemon.
 * @returns Resposta JSON confirmando o cache ou erro de validação.
 */
export async function handleMediaThumbUpload(
  request: Request,
  mediaId: string,
  context: ApiContext,
): Promise<Response> {
  const mediaItem = context.mediaRepo.getMediaById(mediaId);
  if (!mediaItem || !existsSync(mediaItem.path)) {
    return jsonResponse({ ok: false, error: 'Arquivo de mídia não encontrado' }, 404);
  }
  if (mediaItem.type === 'AUDIO') {
    return jsonResponse({ ok: false, error: 'Miniaturas não se aplicam a arquivos de áudio' }, 400);
  }

  const contentType = (request.headers.get('content-type') || '').toLowerCase();
  if (!ALLOWED_THUMB_MIME_PREFIXES.some(prefix => contentType.startsWith(prefix))) {
    return jsonResponse({ ok: false, error: 'Formato de miniatura não suportado (use JPEG, PNG ou WebP)' }, 415);
  }

  const payload = await request.arrayBuffer();
  if (payload.byteLength === 0) {
    return jsonResponse({ ok: false, error: 'Corpo da miniatura vazio' }, 400);
  }
  if (payload.byteLength > MAX_THUMB_UPLOAD_BYTES) {
    return jsonResponse({ ok: false, error: 'Miniatura excede o limite de 512 KB' }, 413);
  }

  const cacheDir = resolveThumbCacheDir(context);
  if (!existsSync(cacheDir)) {
    mkdirSync(cacheDir, { recursive: true });
  }
  const safeId = sanitizeThumbId(mediaItem.id);
  const thumbPath = join(cacheDir, `${safeId}.jpg`);
  const tempPath = `${thumbPath}.tmp`;

  try {
    writeFileSync(tempPath, new Uint8Array(payload));
    renameSync(tempPath, thumbPath);
  } catch (error) {
    if (existsSync(tempPath)) {
      unlinkSync(tempPath);
    }
    throw error;
  }

  return jsonResponse({ ok: true, data: { cached: true } }, 200);
}

/**
 * Serve miniatura JPEG leve em cache para uma imagem ou vídeo local.
 *
 * @param mediaId - Identificador da mídia solicitada.
 * @param context - Contexto de dependências do daemon.
 * @returns Resposta HTTP com imagem JPEG, fallback ou 204/404.
 */
export async function handleMediaThumbRequest(mediaId: string, context: ApiContext): Promise<Response> {
  const mediaItem = context.mediaRepo.getMediaById(mediaId);
  if (!mediaItem || !existsSync(mediaItem.path)) {
    return jsonResponse({ ok: false, error: 'Arquivo de mídia não encontrado' }, 404);
  }
  if (mediaItem.type === 'AUDIO') {
    return new Response(null, { status: 204 });
  }

  const thumbPath = await ensureThumbnail(
    mediaItem.id,
    mediaItem.path,
    mediaItem.type,
    resolveThumbCacheDir(context),
    context.ffmpegBinaryPath ?? 'ffmpeg',
  );
  if (thumbPath) {
    return new Response(Bun.file(thumbPath), {
      status: 200,
      headers: {
        'Content-Type': 'image/jpeg',
        'Cache-Control': 'public, max-age=86400',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  if (mediaItem.type === 'IMAGE') {
    return new Response(Bun.file(mediaItem.path), {
      status: 200,
      headers: {
        'Content-Type': mediaItem.mimeType,
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  return new Response(null, { status: 204 });
}

/**
 * Serve streaming de arquivo de mídia local com suporte a cabeçalho HTTP `Range`.
 *
 * @param request - Requisição HTTP recebida.
 * @param mediaId - Identificador da mídia solicitada.
 * @param context - Contexto de dependências do daemon.
 * @returns Resposta HTTP 206 (parcial) ou 200 (completa).
 */
export function handleMediaStreamRequest(request: Request, mediaId: string, context: ApiContext): Response {
  const mediaItem = context.mediaRepo.getMediaById(mediaId);
  if (!mediaItem || !existsSync(mediaItem.path)) {
    return jsonResponse({ ok: false, error: 'Arquivo de mídia não encontrado para streaming' }, 404);
  }

  const fileSize = statSync(mediaItem.path).size;
  const rangeHeader = request.headers.get('range');
  const bunFile = Bun.file(mediaItem.path);
  const headMethod: string = 'HEAD';
  const isHead = request.method === headMethod;

  if (rangeHeader && fileSize > 0) {
    const parts = rangeHeader.replace(/bytes=/, '').split('-');
    const parsedStart = Number.parseInt(parts[0] ?? '', 10);
    const parsedEnd = Number.parseInt(parts[1] ?? '', 10);
    const startByte = Number.isFinite(parsedStart) ? Math.max(0, Math.min(parsedStart, fileSize - 1)) : 0;
    const endByte = Number.isFinite(parsedEnd) ? Math.max(startByte, Math.min(parsedEnd, fileSize - 1)) : fileSize - 1;
    const chunkSize = endByte - startByte + 1;

    return new Response(isHead ? null : bunFile.slice(startByte, endByte + 1), {
      status: 206,
      headers: {
        'Content-Range': `bytes ${startByte}-${endByte}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': String(chunkSize),
        'Content-Type': mediaItem.mimeType,
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  return new Response(isHead ? null : bunFile, {
    status: 200,
    headers: {
      'Content-Length': String(fileSize),
      'Content-Type': mediaItem.mimeType,
      'Accept-Ranges': 'bytes',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
