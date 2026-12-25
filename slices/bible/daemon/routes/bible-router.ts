/**
 * @module slices/bible/daemon/routes/bible-router
 * @description Roteador REST para operações do motor bíblico: lookup simples e Dual Version (RF-14), busca FTS5, versões e gerenciador de downloads (RF-17).
 */

import { parseChapterOrVerseReference } from '../../contracts/verse-parser';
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

function buildLookupResponsePayload(
  parsedReference: NonNullable<ReturnType<typeof parseChapterOrVerseReference>>,
  verses: ReturnType<ApiContext['bibleRepo']['lookupReference']>,
  versionId: string,
  dualVersionId: string | undefined,
  secondaryVerses: ReturnType<ApiContext['bibleRepo']['lookupReference']> | undefined,
) {
  const firstVerse = verses[0];
  const lastVerse = verses[verses.length - 1];
  const isChapter = Boolean(parsedReference.isChapterOnly && firstVerse && lastVerse);
  return {
    reference: isChapter
      ? `${firstVerse!.bookName} ${firstVerse!.chapter}:${firstVerse!.verse}-${lastVerse!.verse}`
      : parsedReference.normalized,
    book: parsedReference.book,
    chapter: parsedReference.chapter,
    verseStart: isChapter ? firstVerse!.verse : parsedReference.verseStart,
    verseEnd: isChapter ? lastVerse!.verse : parsedReference.verseEnd,
    version: versionId,
    verses,
    dualVersion: dualVersionId || undefined,
    secondaryVerses,
  };
}

function handleBibleLookup(url: URL, context: ApiContext): Response {
  const rawReference = url.searchParams.get('ref') || '';
  if (!rawReference.trim()) {
    return jsonResponse({ ok: false, error: 'Parâmetro "ref" é obrigatório' }, 400);
  }

  const versionId = (url.searchParams.get('version') || 'ACF').toUpperCase();
  const dualVersionId = url.searchParams.get('dualVersion')?.trim().toUpperCase();
  const preferredBookNumber = parsePositiveIntParam(url.searchParams.get('book')) ?? undefined;
  const parsedReference = parseChapterOrVerseReference(rawReference, preferredBookNumber);
  if (!parsedReference) {
    return jsonResponse({ ok: false, error: 'Referência bíblica não reconhecida' }, 400);
  }

  const verses = context.bibleRepo.lookupReference(parsedReference, versionId);
  const dualResult =
    dualVersionId && dualVersionId !== versionId
      ? context.bibleRepo.lookupReference(parsedReference, dualVersionId)
      : [];
  const secondaryVerses = dualResult.length > 0 ? dualResult : undefined;
  const effectiveDualVersion = secondaryVerses ? dualVersionId : undefined;

  return jsonResponse({
    ok: true,
    data: buildLookupResponsePayload(parsedReference, verses, versionId, effectiveDualVersion, secondaryVerses),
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

    const installed = await downloader.installVersionAsync({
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

function handleBibleBooks(url: URL, context: ApiContext): Response {
  const versionId = (url.searchParams.get('version') || 'ACF').toUpperCase();
  return jsonResponse({ ok: true, data: context.bibleRepo.listBooks(versionId) });
}

function parsePositiveIntParam(raw: string | null): number | null {
  const parsed = Number.parseInt(raw || '0', 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : null;
}

function resolveDualChapterVerses(
  context: ApiContext,
  bookNumber: number,
  chapter: number,
  versionId: string,
  dualVersionId?: string,
) {
  if (!dualVersionId || dualVersionId === versionId) return undefined;
  const dualVerses = context.bibleRepo.getChapterVerses(bookNumber, chapter, dualVersionId);
  return dualVerses.length > 0 ? { dualVersion: dualVersionId, secondaryVerses: dualVerses } : undefined;
}

function handleBibleChapter(url: URL, context: ApiContext): Response {
  const bookNumber = parsePositiveIntParam(url.searchParams.get('book'));
  const chapter = parsePositiveIntParam(url.searchParams.get('chapter'));
  if (bookNumber === null || chapter === null) {
    return jsonResponse({ ok: false, error: 'Parâmetros "book" e "chapter" são obrigatórios' }, 400);
  }

  const versionId = (url.searchParams.get('version') || 'ACF').toUpperCase();
  const verses = context.bibleRepo.getChapterVerses(bookNumber, chapter, versionId);
  const firstVerse = verses[0];
  const lastVerse = verses[verses.length - 1];
  if (!firstVerse || !lastVerse) {
    return jsonResponse({ ok: false, error: 'Capítulo não encontrado' }, 404);
  }

  const dualPayload = resolveDualChapterVerses(
    context,
    bookNumber,
    chapter,
    versionId,
    url.searchParams.get('dualVersion')?.trim().toUpperCase(),
  );

  return jsonResponse({
    ok: true,
    data: {
      reference: `${firstVerse.bookName} ${chapter}:${firstVerse.verse}-${lastVerse.verse}`,
      book: firstVerse.bookName,
      chapter,
      verseStart: firstVerse.verse,
      verseEnd: lastVerse.verse,
      version: versionId,
      verses,
      ...dualPayload,
    },
  });
}

function handleBibleSuggest(url: URL, context: ApiContext): Response {
  const query = url.searchParams.get('q') || '';
  const versionId = (url.searchParams.get('version') || 'ACF').toUpperCase();
  const limit = Number.parseInt(url.searchParams.get('limit') || '25', 10);
  const preferredBookNumber = parsePositiveIntParam(url.searchParams.get('book')) ?? undefined;
  return jsonResponse({
    ok: true,
    data: context.bibleRepo.suggest(query, versionId, Number.isFinite(limit) ? limit : 25, preferredBookNumber),
  });
}

const STATIC_ROUTES = new Map<string, RouteHandler>([
  ['GET /api/bible/lookup', (url, context) => handleBibleLookup(url, context)],
  ['GET /api/bible/search', (url, context) => handleBibleSearch(url, context)],
  ['GET /api/bible/books', (url, context) => handleBibleBooks(url, context)],
  ['GET /api/bible/chapter', (url, context) => handleBibleChapter(url, context)],
  ['GET /api/bible/suggest', (url, context) => handleBibleSuggest(url, context)],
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

  const downloader = new BibleDownloader(context.bibleRepo, context.bibleSeedPath);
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
