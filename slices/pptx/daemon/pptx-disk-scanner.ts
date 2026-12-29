/**
 * @module slices/pptx/daemon/pptx-disk-scanner
 * @description Descobre arquivos `.pptx` e `.pdf` adicionados manualmente em `assets/media/files/` e registra no repositório.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, relative, sep } from 'node:path';
import type { PptxPresentation } from '../contracts/pptx-contracts';
import { extractPdfFromBuffer, extractPptxFromBuffer } from './pptx-extractor';
import type { PptxRepository } from './pptx-repository';

const SUPPORTED_EXTENSIONS = new Set(['.pptx', '.pdf']);

function collectDeckFiles(rootDir: string): string[] {
  if (!existsSync(rootDir)) return [];
  const results: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      const fullPath = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (SUPPORTED_EXTENSIONS.has(extname(entry.name).toLowerCase())) {
        results.push(fullPath);
      }
    }
  };
  walk(rootDir);
  return results;
}

const PDF_EXTENSION = '.pdf' as const;
const CURRENT_DIR_MARKER = '.' as const;

/**
 * Varre o diretório de arquivos, registra `.pptx`/`.pdf` ainda não rastreados e retorna os decks recém-criados.
 *
 * @param pptxRepo - Repositório de apresentações PPTX/PDF.
 * @returns Lista de apresentações recém-registradas.
 */
export function scanDiskForUntrackedDecks(pptxRepo: PptxRepository): PptxPresentation[] {
  const rootDir = pptxRepo.getFilesDirectory();
  const knownPaths = new Set(
    pptxRepo
      .listAll()
      .map(deck => deck.filePath)
      .filter((path): path is string => Boolean(path)),
  );
  const created: PptxPresentation[] = [];

  for (const fullPath of collectDeckFiles(rootDir)) {
    if (knownPaths.has(fullPath)) continue;
    const rawBytes = new Uint8Array(readFileSync(fullPath));
    const relDir = relative(rootDir, dirname(fullPath)).split(sep).join('/');
    const filename = fullPath.split(sep).pop() || 'apresentacao';
    const isPdf = extname(filename).toLowerCase() === PDF_EXTENSION;
    const extracted = isPdf ? extractPdfFromBuffer(rawBytes, filename) : extractPptxFromBuffer(rawBytes, filename);
    const saved = pptxRepo.savePresentation({
      ...extracted,
      folder: relDir && relDir !== CURRENT_DIR_MARKER ? relDir : undefined,
      filePath: fullPath,
    });
    created.push(saved);
  }

  return created;
}
