/**
 * @module slices/pptx/daemon/routes/pptx-router
 * @description Roteador REST para ingestão, renderização fiel em disco, pastas isoladas e consulta de apresentações PPTX/PDF (`/api/pptx/*`).
 */

import { existsSync } from 'node:fs';
import { CORS_HEADERS, jsonResponse } from '../../../../apps/daemon/src/api/context';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';
import { openFolderInOs, revealFileInOs } from '../../../../apps/daemon/src/utils/os-explorer';
import { extractPdfFromBuffer, extractPptxFromBuffer } from '../pptx-extractor';
import { detectPptxRenderCapabilities } from '../pptx-engine-detector';
import { renderPptxToSlideImages } from '../pptx-renderer';
import { buildSlideImageUrl, prepareDeckRenderDir, resolveRenderedSlideFile } from '../pptx-render-storage';
import type { PptxRepository } from '../pptx-repository';
import { PptxPresentationSchema, type PptxPresentation, type PptxSlide } from '../../contracts/pptx-contracts';
import { backupPptxExactDelete, backupSingleDeckDelete } from './pptx-trash-backup';

type HttpMethod = 'GET' | 'POST' | 'DELETE';

const HTTP_METHOD_MAP: Record<string, HttpMethod> = {
  GET: 'GET',
  POST: 'POST',
  DELETE: 'DELETE',
};

const SLIDE_ROUTE_PATTERN = /^\/api\/pptx\/slides\/([^/]+)\/(\d+)$/;

type PptxRouteHandler = (request: Request, targetUrl: URL, pptxRepo: PptxRepository) => Promise<Response> | Response;

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function mergeRenderedSlides(
  baseSlides: PptxSlide[],
  deckId: string,
  slideCount: number,
  cacheBust: number,
): PptxSlide[] {
  const totalCount = Math.max(baseSlides.length, slideCount);
  const merged: PptxSlide[] = [];
  for (let index = 0; index < totalCount; index++) {
    const existing = baseSlides[index];
    const hasImage = index < slideCount;
    merged.push({
      index,
      title: existing?.title ?? `Slide ${index + 1}`,
      textLines: existing?.textLines ?? [`Slide ${index + 1}`],
      imageUrl: hasImage ? buildSlideImageUrl(deckId, index, cacheBust) : undefined,
    });
  }
  return merged;
}

async function renderDeckSlidesInPlace(
  pptxRepo: PptxRepository,
  presentation: PptxPresentation,
): Promise<PptxPresentation> {
  if (!presentation.filePath || !existsSync(presentation.filePath)) {
    return presentation;
  }
  const renderDir = prepareDeckRenderDir(pptxRepo.getFilesDirectory(), presentation.id);
  const outcome = await renderPptxToSlideImages(presentation.filePath, renderDir);
  const renderedAt = Date.now();
  const nextSlides =
    outcome.slideCount > 0
      ? mergeRenderedSlides(presentation.slides, presentation.id, outcome.slideCount, renderedAt)
      : presentation.slides.map(slide => ({ ...slide, imageUrl: undefined }));

  const updated: PptxPresentation = {
    ...presentation,
    slides: nextSlides,
    renderEngine: outcome.engine,
    renderWarning: outcome.warning,
    renderedAt,
  };
  return pptxRepo.savePresentation(updated);
}

async function handleIngest(request: Request, _targetUrl: URL, pptxRepo: PptxRepository): Promise<Response> {
  try {
    const body = (await request.json()) as {
      filename?: string;
      fileBase64?: string;
      folder?: string;
      presentation?: unknown;
    };

    const rawBytes = body.fileBase64 ? new Uint8Array(Buffer.from(body.fileBase64, 'base64')) : undefined;

    if (body.presentation) {
      const parsed = PptxPresentationSchema.parse(body.presentation);
      const saved = pptxRepo.savePresentation(
        {
          ...parsed,
          folder: parsed.folder ?? body.folder,
          renderEngine: parsed.renderEngine ?? (parsed.format === 'PDF' ? 'pdfjs_client' : undefined),
          renderedAt: parsed.renderedAt ?? Date.now(),
        },
        rawBytes,
      );
      return jsonResponse({ ok: true, data: saved }, 201);
    }

    if (!rawBytes) {
      return jsonResponse({ ok: false, error: 'fileBase64 ou presentation obrigatório' }, 400);
    }

    const filename = body.filename || 'Apresentacao.pptx';
    const isPdf = filename.toLowerCase().endsWith('.pdf');
    const extracted = isPdf ? extractPdfFromBuffer(rawBytes, filename) : extractPptxFromBuffer(rawBytes, filename);
    if (body.folder) {
      extracted.folder = body.folder;
    }

    const saved = pptxRepo.savePresentation(extracted, rawBytes);
    const finalDeck = isPdf ? saved : await renderDeckSlidesInPlace(pptxRepo, saved);
    return jsonResponse({ ok: true, data: finalDeck }, 201);
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha ao ingerir arquivo PPTX/PDF') }, 400);
  }
}

async function handleRerender(request: Request, _targetUrl: URL, pptxRepo: PptxRepository): Promise<Response> {
  try {
    const body = (await request.json()) as { id?: string };
    if (!body.id) {
      return jsonResponse({ ok: false, error: 'id obrigatório' }, 400);
    }
    const deck = pptxRepo.getById(body.id);
    if (!deck) {
      return jsonResponse({ ok: false, error: 'Apresentação não encontrada' }, 404);
    }
    if (deck.format !== 'PPTX') {
      return jsonResponse({ ok: true, data: deck });
    }
    if (!deck.filePath || !existsSync(deck.filePath)) {
      return jsonResponse({ ok: false, error: 'Arquivo original da apresentação não encontrado em disco' }, 404);
    }
    const rerendered = await renderDeckSlidesInPlace(pptxRepo, deck);
    return jsonResponse({ ok: true, data: rerendered });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha ao re-renderizar apresentação') }, 500);
  }
}

async function handleCapabilities(): Promise<Response> {
  const capabilities = await detectPptxRenderCapabilities();
  return jsonResponse({ ok: true, data: capabilities });
}

function handleServeSlideImage(pathname: string, pptxRepo: PptxRepository): Response | null {
  const match = pathname.match(SLIDE_ROUTE_PATTERN);
  if (!match) return null;
  const rawDeckId = match[1];
  const rawIndex = match[2];
  if (!rawDeckId || !rawIndex) {
    return jsonResponse({ ok: false, error: 'Parâmetros de slide inválidos' }, 400);
  }

  let deckId: string;
  try {
    deckId = decodeURIComponent(rawDeckId);
  } catch {
    return jsonResponse({ ok: false, error: 'Identificador inválido' }, 400);
  }

  const slideIndex = Number.parseInt(rawIndex, 10);
  let resolved;
  try {
    resolved = resolveRenderedSlideFile(pptxRepo.getFilesDirectory(), deckId, slideIndex);
  } catch {
    return jsonResponse({ ok: false, error: 'Identificador inválido' }, 400);
  }
  if (!resolved) {
    return jsonResponse({ ok: false, error: 'Slide não encontrado' }, 404);
  }

  return new Response(Bun.file(resolved.filePath), {
    status: 200,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': resolved.mimeType,
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}

async function handleRename(request: Request, _targetUrl: URL, pptxRepo: PptxRepository): Promise<Response> {
  try {
    const body = (await request.json()) as { id?: string; newTitle?: string; folderPath?: string; newName?: string };
    if (body.folderPath && (body.newName || body.newTitle)) {
      return jsonResponse({
        ok: true,
        data: { path: pptxRepo.renameFolder(body.folderPath, body.newName || body.newTitle || '') },
      });
    }
    if (!body.id || !body.newTitle) {
      return jsonResponse({ ok: false, error: 'id e newTitle são obrigatórios' }, 400);
    }
    const updated = pptxRepo.renamePresentation(body.id, body.newTitle);
    return updated
      ? jsonResponse({ ok: true, data: updated })
      : jsonResponse({ ok: false, error: 'Apresentação não encontrada' }, 404);
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha ao renomear') }, 400);
  }
}

async function handleCreateFolder(request: Request, _targetUrl: URL, pptxRepo: PptxRepository): Promise<Response> {
  try {
    const body = (await request.json()) as { path?: string };
    if (!body.path) return jsonResponse({ ok: false, error: 'Caminho da pasta obrigatório' }, 400);
    return jsonResponse({ ok: true, data: { path: pptxRepo.createFolder(body.path) } });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha ao criar pasta') }, 400);
  }
}

function handleDeleteFolder(_request: Request, targetUrl: URL, pptxRepo: PptxRepository): Response {
  try {
    const folderPath = targetUrl.searchParams.get('path') || '';
    const deleted = pptxRepo.deleteFolder(folderPath);
    return jsonResponse({ ok: deleted, data: { path: folderPath } }, deleted ? 200 : 404);
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha ao remover pasta') }, 400);
  }
}

async function handleMove(request: Request, _targetUrl: URL, pptxRepo: PptxRepository): Promise<Response> {
  try {
    const body = (await request.json()) as { ids?: string[]; targetFolder?: string };
    if (!Array.isArray(body.ids) || body.ids.length === 0)
      return jsonResponse({ ok: false, error: 'ids obrigatório' }, 400);
    return jsonResponse({ ok: true, data: pptxRepo.movePresentations(body.ids, body.targetFolder ?? '') });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha ao mover arquivos') }, 400);
  }
}

async function handleDeleteBatch(request: Request, _targetUrl: URL, pptxRepo: PptxRepository): Promise<Response> {
  try {
    const body = (await request.json()) as { ids?: string[] };
    if (!Array.isArray(body.ids) || body.ids.length === 0)
      return jsonResponse({ ok: false, error: 'ids obrigatório' }, 400);
    return jsonResponse({ ok: true, data: pptxRepo.deletePresentations(body.ids) });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha na exclusão em lote') }, 400);
  }
}

async function handleOpenFolder(request: Request, _targetUrl: URL, pptxRepo: PptxRepository): Promise<Response> {
  try {
    const body = (await request.json().catch(() => ({}))) as { folder?: string };
    const targetDir = pptxRepo.getFilesDirectory(body.folder);
    openFolderInOs(targetDir);
    return jsonResponse({ ok: true, data: { path: targetDir } });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha ao abrir pasta local') }, 500);
  }
}

async function handleRevealFile(request: Request, _targetUrl: URL, pptxRepo: PptxRepository): Promise<Response> {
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

const EXACT_ROUTES: Record<string, PptxRouteHandler> = {
  'GET /api/pptx': (_req, _url, repo) => jsonResponse({ ok: true, data: repo.listAll() }),
  'GET /api/pptx/capabilities': () => handleCapabilities(),
  'POST /api/pptx/ingest': handleIngest,
  'POST /api/pptx/rerender': handleRerender,
  'POST /api/pptx/rename': handleRename,
  'GET /api/pptx/folders': (_req, _url, repo) => jsonResponse({ ok: true, data: repo.listFolders() }),
  'POST /api/pptx/folders': handleCreateFolder,
  'DELETE /api/pptx/folders': handleDeleteFolder,
  'POST /api/pptx/move': handleMove,
  'POST /api/pptx/delete-batch': handleDeleteBatch,
  'POST /api/pptx/rescan': (_req, _url, repo) =>
    jsonResponse({ ok: true, data: { decks: repo.listAll(), folders: repo.listFolders() } }),
  'POST /api/pptx/open-folder': handleOpenFolder,
  'POST /api/pptx/reveal-file': handleRevealFile,
};

/**
 * Processa requisições HTTP direcionadas a `/api/pptx/*`.
 *
 * @param request - Requisição HTTP recebida.
 * @param targetUrl - Objeto URL decomposto.
 * @param context - Contexto de dependências do daemon.
 * @returns Resposta HTTP ou null caso a rota não pertença a esta fatia.
 */
export async function handlePptxRoutes(
  request: Request,
  targetUrl: URL,
  context: ApiContext,
): Promise<Response | null> {
  const { pathname } = targetUrl;
  if (!pathname.startsWith('/api/pptx')) return null;

  const pptxRepo = context.pptxRepo;
  if (!pptxRepo) return jsonResponse({ ok: false, error: 'PptxRepository não inicializado' }, 500);

  const method = HTTP_METHOD_MAP[request.method];
  if (method === 'GET') {
    const slideResponse = handleServeSlideImage(pathname, pptxRepo);
    if (slideResponse) return slideResponse;
  }

  const routeKey = `${request.method} ${pathname}`;
  const exactHandler = EXACT_ROUTES[routeKey];
  if (exactHandler) {
    const backupError = await backupPptxExactDelete(routeKey, request, targetUrl, context, pptxRepo);
    if (backupError) return backupError;
    return exactHandler(request, targetUrl, pptxRepo);
  }

  if (pathname.startsWith('/api/pptx/') && method === 'GET') {
    const presentation = pptxRepo.getById(pathname.replace('/api/pptx/', '').trim());
    return presentation
      ? jsonResponse({ ok: true, data: presentation })
      : jsonResponse({ ok: false, error: 'Apresentação não encontrada' }, 404);
  }
  if (pathname.startsWith('/api/pptx/') && method === 'DELETE') {
    const deckId = pathname.replace('/api/pptx/', '').trim();
    const backupError = backupSingleDeckDelete(deckId, context, pptxRepo);
    if (backupError) return backupError;
    return jsonResponse({ ok: true, data: pptxRepo.deletePresentations([deckId]) });
  }
  return null;
}
