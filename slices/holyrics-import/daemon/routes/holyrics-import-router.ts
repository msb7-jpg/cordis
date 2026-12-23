/**
 * @module slices/holyrics-import/daemon/routes/holyrics-import-router
 * @description Rotas HTTP REST para análise e aplicação seletiva de importações do Holyrics.
 */

import { extname } from 'node:path';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';
import { jsonResponse } from '../../../../apps/daemon/src/api/context';
import { HolyricsApplyRequestSchema, HolyricsScanFolderRequestSchema } from '../../contracts/holyrics-import-contracts';
import { applyHolyricsImport } from '../holyrics-applier';
import {
  deleteStagedScan,
  readFilesFromFolder,
  readFilesFromZip,
  scanHolyricsFiles,
  type RawScannedFile,
} from '../holyrics-scanner';

const HTTP_METHOD = {
  POST: 'POST',
  DELETE: 'DELETE',
} as const;

const ARCHIVE_EXTS = new Set(['.hbac', '.zip']);

const ImportRoutes = {
  SCAN: '/api/holyrics-import/scan',
  APPLY: '/api/holyrics-import/apply',
  SCAN_PREFIX: '/api/holyrics-import/scan/',
} as const;

const MAX_UPLOAD_BYTES = 250 * 1024 * 1024;

async function handleJsonFolderScan(request: Request): Promise<Response> {
  const rawBody = await request.json().catch(() => null);
  const parsed = HolyricsScanFolderRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonResponse({ error: parsed.error.issues[0]?.message ?? 'Caminho inválido.' }, 400);
  }
  try {
    const files = readFilesFromFolder(parsed.data.folderPath);
    return jsonResponse(scanHolyricsFiles(files, parsed.data.folderPath, 'folder'), 200);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Falha ao ler pasta do Holyrics.' }, 400);
  }
}

async function scanUploadedFileList(filesToProcess: File[]): Promise<Response> {
  if (filesToProcess.length === 1) {
    const onlyFile = filesToProcess[0]!;
    const lowerExt = extname(onlyFile.name).toLowerCase();
    const bytes = new Uint8Array(await onlyFile.arrayBuffer());
    if (ARCHIVE_EXTS.has(lowerExt)) {
      const sourceType = lowerExt.endsWith('.hbac') ? 'hbac' : 'zip';
      return jsonResponse(scanHolyricsFiles(readFilesFromZip(bytes), onlyFile.name, sourceType), 200);
    }
    return jsonResponse(scanHolyricsFiles([{ path: onlyFile.name, bytes }], onlyFile.name, 'files'), 200);
  }
  const rawFiles: RawScannedFile[] = [];
  for (const file of filesToProcess) {
    rawFiles.push({ path: file.name, bytes: new Uint8Array(await file.arrayBuffer()) });
  }
  return jsonResponse(scanHolyricsFiles(rawFiles, `${rawFiles.length} arquivos selecionados`, 'files'), 200);
}

async function handleMultipartScan(request: Request): Promise<Response> {
  const formData = await request.formData();
  const uploadedEntries = formData.getAll('files');
  const singleFile = formData.get('file');
  const filesToProcess = [
    ...uploadedEntries.filter((entry): entry is File => entry instanceof File),
    ...(singleFile instanceof File ? [singleFile] : []),
  ];
  if (filesToProcess.length === 0) {
    return jsonResponse({ error: 'Envie um arquivo .hbac, .zip ou arquivos do Holyrics.' }, 400);
  }
  const totalSize = filesToProcess.reduce((sum, file) => sum + file.size, 0);
  if (totalSize > MAX_UPLOAD_BYTES) {
    return jsonResponse({ error: 'O tamanho total do upload excede o limite de 250 MB.' }, 413);
  }
  try {
    return await scanUploadedFileList(filesToProcess);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Falha ao analisar arquivo do Holyrics.' }, 400);
  }
}

async function handleScanRequest(request: Request): Promise<Response> {
  const contentType = request.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) return handleJsonFolderScan(request);
  if (contentType.includes('multipart/form-data')) return handleMultipartScan(request);
  return jsonResponse({ error: 'Content-Type não suportado. Use multipart/form-data ou application/json.' }, 415);
}

async function handleApplyRequest(request: Request, context: ApiContext): Promise<Response> {
  const rawBody = await request.json().catch(() => null);
  const parsed = HolyricsApplyRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return jsonResponse({ error: parsed.error.issues[0]?.message ?? 'Payload inválido.' }, 400);
  }

  try {
    const report = applyHolyricsImport(parsed.data.scanId, parsed.data.selectedItemIds, parsed.data.overwriteExisting, {
      songRepo: context.songRepo,
      songHistoryRepo: context.songHistoryRepo,
      bibleRepo: context.bibleRepo,
      mediaRepo: context.mediaRepo,
      displayRepo: context.displayRepo,
      liturgyRepo: context.liturgyRepo,
    });
    return jsonResponse(report, 200);
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Falha ao aplicar importação do Holyrics.' },
      400,
    );
  }
}

/**
 * Despacha requisições `/api/holyrics-import/*`.
 *
 * @param request - Requisição HTTP recebida pelo servidor Bun.
 * @param targetUrl - URL já analisada da requisição.
 * @param context - Contexto com repositórios do daemon.
 * @returns Resposta HTTP ou `null` quando a rota não corresponde.
 */
export async function handleHolyricsImportRoutes(
  request: Request,
  targetUrl: URL,
  context: ApiContext,
): Promise<Response | null> {
  if (targetUrl.pathname === ImportRoutes.SCAN && request.method === HTTP_METHOD.POST) {
    return handleScanRequest(request);
  }
  if (targetUrl.pathname === ImportRoutes.APPLY && request.method === HTTP_METHOD.POST) {
    return handleApplyRequest(request, context);
  }
  if (targetUrl.pathname.startsWith(ImportRoutes.SCAN_PREFIX) && request.method === HTTP_METHOD.DELETE) {
    const scanId = targetUrl.pathname.slice(ImportRoutes.SCAN_PREFIX.length).trim();
    if (!scanId) return jsonResponse({ error: 'scanId obrigatório.' }, 400);
    return jsonResponse({ deleted: deleteStagedScan(scanId) }, 200);
  }
  return null;
}
