/**
 * @module slices/bible/daemon/routes/bible-router
 * @description Roteador REST para operações do motor bíblico: lookup simples e Dual Version (RF-14), busca FTS5, versões e gerenciador de downloads (RF-17).
 */

import { parseVerseReference } from '../verse-parser';
import { BibleDownloader } from '../bible-downloader';
import { jsonResponse } from '../../../../apps/daemon/src/api/context';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';
import type { ExtractedBibleData } from '../../contracts/bible-contracts';

type RouteHandler = (
  url: URL,
  context: ApiContext,
  downloader: BibleDownloader,
  request?: Request,
) => Promise<Response> | Response;

function handleBibleLookup(url: URL, context: ApiContext): Response {
  const rawReference = url.searchParams.get('ref') || '';
  const versionId = (url.searchParams.get('version') || 'ACF').toUpperCase();
  const dualVersionId = url.searchParams.get('dualVersion')?.trim().toUpperCase();

  if (!rawReference.trim()) {
    return jsonResponse({ ok: false, error: 'Parâmetro "ref" é obrigatório' }, 400);
  }

  const parsedReference = parseVerseReference(rawReference);
  if (!parsedReference) {
    return jsonResponse({ ok: false, error: 'Referência bíblica não reconhecida' }, 400);
  }

  const verses = context.bibleRepo.lookupReference(parsedReference, versionId);
  let secondaryVerses = undefined;

  if (dualVersionId && dualVersionId !== versionId) {
    const dualResult = context.bibleRepo.lookupReference(parsedReference, dualVersionId);
    if (dualResult.length > 0) {
      secondaryVerses = dualResult;
    }
  }

  return jsonResponse({
    ok: true,
    data: {
      reference: parsedReference.normalized,
      book: parsedReference.book,
      chapter: parsedReference.chapter,
      verseStart: parsedReference.verseStart,
      verseEnd: parsedReference.verseEnd,
      version: versionId,
      verses,
      dualVersion: dualVersionId || undefined,
      secondaryVerses,
    },
  });
}

function handleBibleSearch(url: URL, context: ApiContext): Response {
  const searchQuery = url.searchParams.get('q') || '';
  const versionId = url.searchParams.get('version') || 'ACF';
  const limit = parseInt(url.searchParams.get('limit') || '25', 10);

  if (!searchQuery.trim()) {
    return jsonResponse({ ok: true, data: [] });
  }

  const searchResults = context.bibleRepo.search(searchQuery, {
    versionId,
    limit,
  });

  return jsonResponse({
    ok: true,
    data: searchResults,
  });
}

async function handleInstallDownload(
  _url: URL,
  _context: ApiContext,
  downloader: BibleDownloader,
  request?: Request,
): Promise<Response> {
  if (!request) {
    return jsonResponse({ ok: false, error: 'Requisição ausente' }, 400);
  }

  try {
    const body = (await request.json()) as {
      versionId?: string;
      versionName?: string;
      bibBase64?: string;
      extractedData?: ExtractedBibleData;
    };

    if (!body.versionId || !body.versionId.trim()) {
      return jsonResponse({ ok: false, error: 'versionId é obrigatório' }, 400);
    }

    const installed = downloader.installVersion({
      versionId: body.versionId,
      versionName: body.versionName,
      bibBuffer: body.bibBase64 ? Buffer.from(body.bibBase64, 'base64') : undefined,
      extractedData: body.extractedData,
    });

    return jsonResponse({
      ok: true,
      data: installed,
    });
  } catch (error: unknown) {
    return jsonResponse(
      {
        ok: false,
        error: error instanceof Error ? error.message : 'Falha ao instalar versão bíblica',
      },
      400,
    );
  }
}

const STATIC_ROUTES = new Map<string, RouteHandler>([
  ['GET /api/bible/lookup', (url, context) => handleBibleLookup(url, context)],
  ['GET /api/bible/search', (url, context) => handleBibleSearch(url, context)],
  ['GET /api/bible/versions', (_url, context) => jsonResponse({ ok: true, data: context.bibleRepo.listVersions() })],
  [
    'GET /api/bible/downloads',
    (_url, _context, downloader) => jsonResponse({ ok: true, data: downloader.listAvailableDownloads() }),
  ],
  ['POST /api/bible/downloads/install', handleInstallDownload],
]);

const DELETE_METHOD = 'DELETE' as const;

/**
 * Manipula rotas que iniciam com `/api/bible`.
 *
 * @param url - Instância URL da requisição HTTP recebida.
 * @param context - Contexto injetado contendo o `BibleRepository`.
 * @param request - Requisição HTTP opcional para operações POST/DELETE do gerenciador de downloads.
 * @returns Instância Response ou null caso a rota não pertença a este roteador.
 */
export async function handleBibleRoutes(url: URL, context: ApiContext, request?: Request): Promise<Response | null> {
  if (!url.pathname.startsWith('/api/bible')) {
    return null;
  }

  const downloader = new BibleDownloader(context.bibleRepo);
  const method = request?.method || 'GET';
  const staticHandler = STATIC_ROUTES.get(`${method} ${url.pathname}`);
  if (staticHandler) {
    return staticHandler(url, context, downloader, request);
  }

  if (url.pathname.startsWith('/api/bible/downloads/') && method.toUpperCase() === DELETE_METHOD) {
    const versionId = url.pathname.replace('/api/bible/downloads/', '').trim();
    const removed = context.bibleRepo.removeVersion(versionId);
    if (!removed) {
      return jsonResponse({ ok: false, error: 'Não é possível remover a única tradução ativa' }, 400);
    }
    return jsonResponse({
      ok: true,
      data: downloader.listAvailableDownloads(),
    });
  }

  return null;
}
