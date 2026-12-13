/**
 * @module slices/pptx/daemon/routes/pptx-router
 * @description Roteador REST para ingestão, pastas isoladas em `assets/media/files/` e consulta de apresentações PPTX/PDF (`/api/pptx/*`).
 */

import { jsonResponse } from '../../../../apps/daemon/src/api/context';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';
import { openFolderInOs, revealFileInOs } from '../../../../apps/daemon/src/utils/os-explorer';
import { extractPdfFromBuffer, extractPptxFromBuffer } from '../pptx-extractor';
import type { PptxRepository } from '../pptx-repository';
import { PptxPresentationSchema } from '../../contracts/pptx-contracts';

type HttpMethod = 'GET' | 'POST' | 'DELETE';

const HTTP_METHOD_MAP: Record<string, HttpMethod> = {
  GET: 'GET',
  POST: 'POST',
  DELETE: 'DELETE',
};

type PptxRouteHandler = (request: Request, targetUrl: URL, pptxRepo: PptxRepository) => Promise<Response> | Response;

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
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
      if (body.folder && !parsed.folder) {
        parsed.folder = body.folder;
      }
      return jsonResponse({ ok: true, data: pptxRepo.savePresentation(parsed, rawBytes) }, 201);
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

    return jsonResponse({ ok: true, data: pptxRepo.savePresentation(extracted, rawBytes) }, 201);
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha ao ingerir arquivo PPTX/PDF') }, 400);
  }
}

async function handleRename(request: Request, _targetUrl: URL, pptxRepo: PptxRepository): Promise<Response> {
  try {
    const body = (await request.json()) as {
      id?: string;
      newTitle?: string;
      folderPath?: string;
      newName?: string;
    };
    if (body.folderPath && (body.newName || body.newTitle)) {
      const nextPath = pptxRepo.renameFolder(body.folderPath, body.newName || body.newTitle || '');
      return jsonResponse({ ok: true, data: { path: nextPath } });
    }
    if (!body.id || !body.newTitle) {
      return jsonResponse({ ok: false, error: 'id e newTitle são obrigatórios' }, 400);
    }
    const updated = pptxRepo.renamePresentation(body.id, body.newTitle);
    if (!updated) {
      return jsonResponse({ ok: false, error: 'Apresentação não encontrada' }, 404);
    }
    return jsonResponse({ ok: true, data: updated });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha ao renomear') }, 400);
  }
}

async function handleCreateFolder(request: Request, _targetUrl: URL, pptxRepo: PptxRepository): Promise<Response> {
  try {
    const body = (await request.json()) as { path?: string };
    if (!body.path) {
      return jsonResponse({ ok: false, error: 'Caminho da pasta obrigatório' }, 400);
    }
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
    if (!Array.isArray(body.ids) || body.ids.length === 0) {
      return jsonResponse({ ok: false, error: 'ids obrigatório' }, 400);
    }
    return jsonResponse({ ok: true, data: pptxRepo.movePresentations(body.ids, body.targetFolder ?? '') });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: errorMessage(error, 'Falha ao mover arquivos') }, 400);
  }
}

async function handleDeleteBatch(request: Request, _targetUrl: URL, pptxRepo: PptxRepository): Promise<Response> {
  try {
    const body = (await request.json()) as { ids?: string[] };
    if (!Array.isArray(body.ids) || body.ids.length === 0) {
      return jsonResponse({ ok: false, error: 'ids obrigatório' }, 400);
    }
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
    if (!deck) {
      return jsonResponse({ ok: false, error: 'Apresentação não encontrada' }, 404);
    }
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
  'POST /api/pptx/ingest': handleIngest,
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
  if (!pathname.startsWith('/api/pptx')) {
    return null;
  }

  const pptxRepo = context.pptxRepo;
  if (!pptxRepo) {
    return jsonResponse({ ok: false, error: 'PptxRepository não inicializado' }, 500);
  }

  const exactHandler = EXACT_ROUTES[`${request.method} ${pathname}`];
  if (exactHandler) {
    return exactHandler(request, targetUrl, pptxRepo);
  }

  const method = HTTP_METHOD_MAP[request.method];
  if (pathname.startsWith('/api/pptx/') && method === 'GET') {
    const id = pathname.replace('/api/pptx/', '').trim();
    const presentation = pptxRepo.getById(id);
    if (!presentation) {
      return jsonResponse({ ok: false, error: 'Apresentação não encontrada' }, 404);
    }
    return jsonResponse({ ok: true, data: presentation });
  }

  if (pathname.startsWith('/api/pptx/') && method === 'DELETE') {
    const id = pathname.replace('/api/pptx/', '').trim();
    return jsonResponse({ ok: true, data: pptxRepo.deletePresentations([id]) });
  }

  return null;
}
