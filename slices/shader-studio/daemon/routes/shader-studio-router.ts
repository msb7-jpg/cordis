/**
 * @module slices/shader-studio/daemon/routes/shader-studio-router
 * @description Rota REST para salvar fundos animados `.webm` gerados no Estúdio diretamente em `WORSHIP_BG` ou `BIBLE_BG`.
 */

import { existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { jsonResponse, type ApiContext } from '../../../../apps/daemon/src/api/context';
import { SaveWebmPayloadSchema } from '../../contracts/shader-studio-contracts';

function sanitizeWebmFilename(rawName: string): string {
  const base = basename(rawName.trim())
    .replace(/\.webm$/i, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${base || `fundo-${Date.now()}`}.webm`;
}

const SAVE_WEBM_PATH = '/api/shader-studio/save-webm' as const;
const HTTP_POST = 'POST' as const;

/**
 * Processa `POST /api/shader-studio/save-webm` gravando o vídeo na pasta de fundos e reescaneando a biblioteca.
 *
 * @param request - Requisição HTTP recebida.
 * @param targetUrl - URL decomposta da requisição.
 * @param context - Contexto de dependências do daemon.
 * @returns Resposta HTTP ou `null` caso a rota não pertença a esta fatia.
 */
export async function handleShaderStudioRoutes(
  request: Request,
  targetUrl: URL,
  context: ApiContext,
): Promise<Response | null> {
  if (targetUrl.pathname !== SAVE_WEBM_PATH || request.method !== HTTP_POST) {
    return null;
  }

  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = SaveWebmPayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonResponse({ ok: false, error: 'Payload inválido para salvar vídeo .webm.' }, 400);
    }

    const mediaRepo = context.mediaRepo;
    if (!mediaRepo) {
      return jsonResponse({ ok: false, error: 'MediaRepository não inicializado.' }, 500);
    }

    const { filename, scope, videoBase64 } = parsed.data;
    const safeName = sanitizeWebmFilename(filename);
    const targetDir = mediaRepo.getMediaDirectory('VIDEO', scope);
    if (!existsSync(targetDir)) {
      mkdirSync(targetDir, { recursive: true });
    }

    const targetPath = join(targetDir, safeName);
    const tempPath = `${targetPath}.tmp`;
    const bytes = new Uint8Array(Buffer.from(videoBase64, 'base64'));
    writeFileSync(tempPath, bytes);
    renameSync(tempPath, targetPath);

    mediaRepo.scanMediaDirectory(true);
    const savedItem = mediaRepo
      .listMedia({ scope })
      .find(item => item.name === safeName || item.path.endsWith(safeName));

    return jsonResponse({ ok: true, data: savedItem ?? { name: safeName, scope } }, 201);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Falha ao salvar fundo animado.';
    return jsonResponse({ ok: false, error: message }, 500);
  }
}
