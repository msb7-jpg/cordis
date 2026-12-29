/**
 * @module slices/pptx/daemon/routes/pptx-raw-route
 * @description Serve o arquivo original `.pptx`/`.pdf` para renderização client-side via PDF.js ou download local.
 */

import { existsSync } from 'node:fs';
import { CORS_HEADERS, jsonResponse } from '../../../../apps/daemon/src/api/context';
import { openFolderInOs, revealFileInOs } from '../../../../apps/daemon/src/utils/os-explorer';
import type { PptxRepository } from '../pptx-repository';

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

/**
 * Abre a pasta de apresentações no explorador nativo do sistema operacional.
 *
 * @param request - Requisição HTTP com campo opcional `folder`.
 * @param _targetUrl - URL parseada (não utilizada).
 * @param pptxRepo - Repositório de apresentações PPTX/PDF.
 * @returns Resposta JSON com o caminho aberto.
 */
export async function handleOpenFolder(request: Request, _targetUrl: URL, pptxRepo: PptxRepository): Promise<Response> {
  try {
    const body = (await request.json().catch(() => ({}))) as { folder?: string };
    const targetDir = pptxRepo.getFilesDirectory(body.folder);
    openFolderInOs(targetDir);
    return jsonResponse({ ok: true, data: { path: targetDir } });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha ao abrir pasta local') }, 500);
  }
}

/**
 * Revela um arquivo PPTX/PDF específico no explorador nativo do sistema operacional.
 *
 * @param request - Requisição HTTP com campo `id`.
 * @param _targetUrl - URL parseada (não utilizada).
 * @param pptxRepo - Repositório de apresentações PPTX/PDF.
 * @returns Resposta JSON com o caminho revelado.
 */
export async function handleRevealFile(request: Request, _targetUrl: URL, pptxRepo: PptxRepository): Promise<Response> {
  try {
    const body = (await request.json()) as { id?: string };
    const deck = body.id ? pptxRepo.getById(body.id) : null;
    if (!deck) return jsonResponse({ ok: false, error: 'Apresentação não encontrada' }, 404);
    if (deck.filePath) {
      revealFileInOs(deck.filePath);
      return jsonResponse({ ok: true, data: { path: deck.filePath } });
    }
    const fallbackDir = pptxRepo.getFilesDirectory(deck.folder);
    openFolderInOs(fallbackDir);
    return jsonResponse({ ok: true, data: { path: fallbackDir } });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha ao revelar arquivo') }, 500);
  }
}

/**
 * Responde `GET /api/pptx/raw/:id` entregando o binário original salvo em disco.
 *
 * @param pathname - Caminho da URL requisitada.
 * @param pptxRepo - Repositório de apresentações PPTX/PDF.
 * @returns Resposta HTTP com o arquivo ou `null` quando a rota não corresponde.
 */
export function handleServeRawDeck(pathname: string, pptxRepo: PptxRepository): Response | null {
  if (!pathname.startsWith('/api/pptx/raw/')) return null;
  const deckId = decodeURIComponent(pathname.replace('/api/pptx/raw/', '').trim());
  const deck = pptxRepo.getById(deckId);
  if (!deck || !deck.filePath || !existsSync(deck.filePath)) {
    return jsonResponse({ ok: false, error: 'Arquivo original não encontrado' }, 404);
  }
  const contentType =
    deck.format === 'PDF'
      ? 'application/pdf'
      : 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
  return new Response(Bun.file(deck.filePath), {
    status: 200,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': contentType,
      'Cache-Control': 'private, max-age=3600',
    },
  });
}
