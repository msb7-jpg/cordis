/**
 * @module slices/holyrics-import/daemon/holyrics-scanner
 * @description Gerencia cache de staging e orquestra a varredura de arquivos `.hbac`, `.zip` ou pastas locais do Holyrics.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { unzipSync } from 'fflate';
import {
  IMPORT_CATEGORY_META,
  type HolyricsScanResult,
  type ImportCategoryId,
  type ImportCategorySummary,
  type ImportItemPreview,
  type ImportSourceType,
  type UnsupportedFileEntry,
} from '../contracts/holyrics-import-contracts';
import { classifyScannedFile, type RawScannedFile, type StagedImportItem } from './holyrics-scan-handlers';

export type { RawScannedFile, StagedImportItem };

const SCAN_TTL_MS = 15 * 60 * 1000;
const MAX_STAGED_SCANS = 5;

/** Sessão de varredura mantida em memória com TTL para aplicação seletiva. */
interface StagedScan {
  scanId: string;
  createdAt: number;
  result: HolyricsScanResult;
  stagedItems: Map<string, StagedImportItem>;
}

const scanCache = new Map<string, StagedScan>();

function pruneScanCache(): void {
  const now = Date.now();
  for (const [scanId, entry] of scanCache.entries()) {
    if (now - entry.createdAt > SCAN_TTL_MS) scanCache.delete(scanId);
  }
  while (scanCache.size >= MAX_STAGED_SCANS) {
    const oldestKey = scanCache.keys().next().value;
    if (!oldestKey) break;
    scanCache.delete(oldestKey);
  }
}

/**
 * Obtém uma sessão de varredura em staging caso ainda não tenha expirado.
 *
 * @param scanId - Identificador da sessão.
 * @returns Sessão ativa ou `undefined`.
 */
export function getStagedScan(scanId: string): StagedScan | undefined {
  const entry = scanCache.get(scanId);
  if (!entry) return undefined;
  if (Date.now() - entry.createdAt > SCAN_TTL_MS) {
    scanCache.delete(scanId);
    return undefined;
  }
  return entry;
}

/**
 * Remove uma sessão de varredura do cache em memória.
 *
 * @param scanId - Identificador da sessão.
 * @returns Verdadeiro se a sessão existia e foi removida.
 */
export function deleteStagedScan(scanId: string): boolean {
  return scanCache.delete(scanId);
}

function collectFilesFromFolder(folderPath: string, rootPath: string, output: RawScannedFile[]): void {
  for (const entry of readdirSync(folderPath, { withFileTypes: true })) {
    const fullPath = join(folderPath, entry.name);
    if (entry.isDirectory()) {
      collectFilesFromFolder(fullPath, rootPath, output);
    } else if (entry.isFile()) {
      output.push({
        path: relative(rootPath, fullPath).replace(/\\/g, '/'),
        bytes: new Uint8Array(readFileSync(fullPath)),
      });
    }
  }
}

/**
 * Extrai todos os arquivos não vazios de um arquivo `.hbac` ou `.zip` em memória.
 *
 * @param zipBytes - Bytes do arquivo compactado.
 * @returns Lista de arquivos brutos encontrados.
 */
export function readFilesFromZip(zipBytes: Uint8Array): RawScannedFile[] {
  const extracted = unzipSync(zipBytes);
  const files: RawScannedFile[] = [];
  for (const [entryPath, fileData] of Object.entries(extracted)) {
    if (!fileData || fileData.length === 0 || entryPath.endsWith('/')) continue;
    files.push({ path: entryPath.replace(/\\/g, '/'), bytes: fileData });
  }
  return files;
}

/**
 * Percorre recursivamente uma pasta local do Holyrics e carrega seus arquivos, incluindo `../config.properties` se existir.
 *
 * @param folderPath - Caminho absoluto da pasta no disco.
 * @returns Lista de arquivos brutos encontrados.
 */
export function readFilesFromFolder(folderPath: string): RawScannedFile[] {
  if (!statSync(folderPath).isDirectory()) {
    throw new Error('O caminho informado não é um diretório válido.');
  }
  const files: RawScannedFile[] = [];
  collectFilesFromFolder(folderPath, folderPath, files);
  const siblingConfig = join(dirname(folderPath), 'config.properties');
  try {
    if (statSync(siblingConfig).isFile() && !files.some(entry => entry.path.endsWith('config.properties'))) {
      files.push({ path: 'config.properties', bytes: new Uint8Array(readFileSync(siblingConfig)) });
    }
  } catch {
    // config.properties opcional no diretório pai.
  }
  return files;
}

function buildCategorySummaries(items: ImportItemPreview[]): ImportCategorySummary[] {
  const grouped = new Map<ImportCategoryId, ImportItemPreview[]>();
  for (const item of items) {
    const current = grouped.get(item.category) ?? [];
    current.push(item);
    grouped.set(item.category, current);
  }
  return Array.from(grouped.entries()).map(([categoryId, categoryItems]) => {
    const meta = IMPORT_CATEGORY_META[categoryId];
    const hasPartial = categoryItems.some(entry => entry.status === 'partial');
    const allUnsupported = categoryItems.every(entry => entry.status === 'unsupported');
    return {
      id: categoryId,
      title: meta.title,
      description: meta.description,
      status: allUnsupported ? 'unsupported' : hasPartial ? 'partial' : meta.defaultStatus,
      itemCount: categoryItems.length,
      selectedCount: categoryItems.filter(entry => entry.selectedByDefault).length,
      unsupportedReason: allUnsupported ? categoryItems.find(entry => entry.warning)?.warning : undefined,
    };
  });
}

/**
 * Analisa uma lista de arquivos brutos do Holyrics e gera `HolyricsScanResult` + staging em memória.
 *
 * @param rawFiles - Arquivos extraídos da origem.
 * @param sourceName - Nome legível da origem (arquivo ou pasta).
 * @param sourceType - Tipo de origem (`hbac`, `zip`, `folder`, `files`).
 * @returns Resultado completo de análise pronto para exibição na UI.
 */
export function scanHolyricsFiles(
  rawFiles: RawScannedFile[],
  sourceName: string,
  sourceType: ImportSourceType,
): HolyricsScanResult {
  pruneScanCache();
  const scanId = crypto.randomUUID();
  const items: ImportItemPreview[] = [];
  const warnings: string[] = [];
  const skippedUnsupportedFiles: UnsupportedFileEntry[] = [];
  const stagedItems = new Map<string, StagedImportItem>();

  const collector = {
    scanId,
    items,
    warnings,
    skippedUnsupportedFiles,
    registerItem(preview: ImportItemPreview, staged?: StagedImportItem) {
      items.push(preview);
      if (staged) stagedItems.set(preview.id, staged);
    },
  };

  for (const file of rawFiles) classifyScannedFile(file, collector);

  const result: HolyricsScanResult = {
    scanId,
    sourceName,
    sourceType,
    scannedAt: new Date().toISOString(),
    totalFilesFound: rawFiles.length,
    items,
    categories: buildCategorySummaries(items),
    warnings,
    skippedUnsupportedFiles,
  };

  scanCache.set(scanId, { scanId, createdAt: Date.now(), result, stagedItems });
  return result;
}
