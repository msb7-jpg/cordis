/**
 * @module slices/pptx/daemon/pptx-disk-scanner
 * @description Descobre arquivos `.pptx`/`.pdf` em `assets/media/files/` e identifica decks sem miniatura renderizada para reprocessamento idempotente.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, relative, sep } from 'node:path';
import { createLogger } from '@cordis/core/logger';
import type { PptxPresentation } from '../contracts/pptx-contracts';
import { comparePptxNames } from '../contracts/pptx-sort-helpers';
import { detectPptxRenderCapabilities } from './pptx-engine-detector';
import { extractPdfFromBuffer, extractPptxFromBuffer } from './pptx-extractor';
import { resolveRenderedSlideFile } from './pptx-render-storage';
import type { PptxRepository } from './pptx-repository';

const logger = createLogger('pptx-disk-scanner');

const SUPPORTED_EXTENSIONS = new Set(['.pptx', '.pdf']);
const PDF_EXTENSION = '.pdf' as const;
const PDF_FORMAT = 'PDF' as const;
const TEXT_FALLBACK_ENGINE = 'text_fallback' as const;
const CURRENT_DIR_MARKER = '.' as const;

let activeDiskSync: Promise<{ created: PptxPresentation[]; rerendered: PptxPresentation[] }> | null = null;

function collectDeckFiles(rootDir: string): string[] {
  if (!existsSync(rootDir)) return [];
  const results: string[] = [];
  const walk = (dir: string) => {
    const entries = readdirSync(dir, { withFileTypes: true }).sort((first, second) =>
      comparePptxNames(first.name, second.name),
    );
    for (const entry of entries) {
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
  return results.sort(comparePptxNames);
}

/** Opções de disponibilidade de motores reais para decisão de re-render. */
interface DeckRerenderOptions {
  hasRealPptxRenderer?: boolean;
  hasRealPdfRenderer?: boolean;
}

function deckNeedsRerender(deck: PptxPresentation, filesRootDir: string, options: DeckRerenderOptions): boolean {
  if (!deck.filePath || !existsSync(deck.filePath)) return false;
  if (!deck.renderedAt) return true;
  if (deck.slides.length === 0) return true;

  if (deck.renderEngine === TEXT_FALLBACK_ENGINE) {
    return deck.format === PDF_FORMAT ? Boolean(options.hasRealPdfRenderer) : Boolean(options.hasRealPptxRenderer);
  }
  if (deck.slides.some(slide => !slide.imageUrl)) return true;
  if (!resolveRenderedSlideFile(filesRootDir, deck.id, 0)) return true;
  return false;
}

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
    try {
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
    } catch (error: unknown) {
      logger.warn({ err: error, filePath: fullPath }, 'Falha ao extrair deck encontrado em disco');
    }
  }

  return created;
}

/**
 * Lista decks já registrados que possuem arquivo em disco mas estão sem miniaturas renderizadas válidas.
 *
 * @param pptxRepo - Repositório de apresentações PPTX/PDF.
 * @param options - Disponibilidade de motores reais para reprocessar `text_fallback`.
 * @returns Lista de apresentações elegíveis para re-renderização.
 */
export function findDecksNeedingRerender(
  pptxRepo: PptxRepository,
  options: DeckRerenderOptions = {},
): PptxPresentation[] {
  const rootDir = pptxRepo.getFilesDirectory();
  return pptxRepo.listAll().filter(deck => deckNeedsRerender(deck, rootDir, options));
}

/**
 * Executa descoberta de novos arquivos e re-renderização de decks pendentes com lock contra concorrência.
 *
 * @param pptxRepo - Repositório de apresentações PPTX/PDF.
 * @param renderDeck - Função responsável por renderizar os slides de um deck in-place.
 * @returns Resumo dos decks criados e re-renderizados.
 */
export function syncPptxLibraryFromDisk(
  pptxRepo: PptxRepository,
  renderDeck: (deck: PptxPresentation) => Promise<PptxPresentation>,
): Promise<{ created: PptxPresentation[]; rerendered: PptxPresentation[] }> {
  if (activeDiskSync) return activeDiskSync;

  activeDiskSync = (async () => {
    const capabilities = await detectPptxRenderCapabilities();
    const rerenderOptions: DeckRerenderOptions = {
      hasRealPptxRenderer: capabilities.preferredEngine !== TEXT_FALLBACK_ENGINE,
      hasRealPdfRenderer: capabilities.pdfRasterizer !== 'none',
    };

    const created = scanDiskForUntrackedDecks(pptxRepo);
    const createdIds = new Set(created.map(deck => deck.id));
    const pendingRerender = findDecksNeedingRerender(pptxRepo, rerenderOptions).filter(
      deck => !createdIds.has(deck.id),
    );
    const targets = [...created, ...pendingRerender];
    const rerendered: PptxPresentation[] = [];

    for (const deck of targets) {
      try {
        const updated = await renderDeck(deck);
        rerendered.push(updated);
      } catch (error: unknown) {
        logger.warn({ err: error, deckId: deck.id, filePath: deck.filePath }, 'Falha ao re-renderizar deck no sync');
      }
    }

    if (created.length > 0 || rerendered.length > 0) {
      logger.info({ createdCount: created.length, rerenderedCount: rerendered.length }, 'Sync de decks PPTX concluído');
    }
    return { created, rerendered };
  })().finally(() => {
    activeDiskSync = null;
  });

  return activeDiskSync;
}
