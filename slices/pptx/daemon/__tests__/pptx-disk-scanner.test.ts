/**
 * @module slices/pptx/daemon/__tests__/pptx-disk-scanner.test
 * @description Testes happy/edge para descoberta automática de `.pptx` e `.pdf` em disco.
 */

import { afterEach, describe, expect, it } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { PptxPresentation } from '../../contracts/pptx-contracts';
import { findDecksNeedingRerender, scanDiskForUntrackedDecks, syncPptxLibraryFromDisk } from '../pptx-disk-scanner';
import { formatSlideFilename, prepareDeckRenderDir } from '../pptx-render-storage';
import type { PptxRepository } from '../pptx-repository';

const tempDirs: string[] = [];

function createTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'cordis-pptx-scan-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && existsSync(dir)) rmSync(dir, { recursive: true, force: true });
  }
});

describe('scanDiskForUntrackedDecks', () => {
  it('retorna lista vazia quando diretório não existe (edge)', () => {
    const fakeRepo = {
      getFilesDirectory: () => '/tmp/cordis-nonexistent-dir-xyz',
      listAll: () => [],
      savePresentation: (deck: PptxPresentation) => deck,
    } as unknown as PptxRepository;

    expect(scanDiskForUntrackedDecks(fakeRepo)).toEqual([]);
  });

  it('descobre novos .pdf em subpasta e ignora arquivos ocultos, não suportados e já registrados', () => {
    const rootDir = createTempDir();
    const subDir = join(rootDir, 'cultos');
    mkdirSync(subDir, { recursive: true });
    const knownPath = join(rootDir, 'ja-existe.pdf');
    const newPdfPath = join(subDir, 'novo.pdf');

    writeFileSync(knownPath, Buffer.from('%PDF-1.4'));
    writeFileSync(newPdfPath, Buffer.from('%PDF-1.4'));
    writeFileSync(join(rootDir, '.oculto.pdf'), Buffer.from('%PDF-1.4'));
    writeFileSync(join(rootDir, 'notas.txt'), 'ignored');

    const saved: Array<{ folder?: string; filePath?: string }> = [];
    const fakeRepo = {
      getFilesDirectory: () => rootDir,
      listAll: () => [{ filePath: knownPath }],
      savePresentation: (deck: { folder?: string; filePath?: string }) => {
        saved.push(deck);
        return deck as PptxPresentation;
      },
    } as unknown as PptxRepository;

    const created = scanDiskForUntrackedDecks(fakeRepo);
    expect(created.length).toBe(1);
    expect(saved[0]?.filePath).toBe(newPdfPath);
    expect(saved[0]?.folder).toBe('cultos');
  });
});

describe('findDecksNeedingRerender', () => {
  it('detecta decks sem renderedAt, sem imageUrl, sem arquivo em disco ou text_fallback com motor disponível', () => {
    const rootDir = createTempDir();
    const deckFile = join(rootDir, 'culto.pptx');
    writeFileSync(deckFile, Buffer.from('PK'));

    const missingRenderedAt: PptxPresentation = {
      id: 'deck-no-date',
      title: 'Sem Data',
      filename: 'culto.pptx',
      format: 'PPTX',
      filePath: deckFile,
      createdAt: 1,
      slides: [{ index: 0, title: 'S1', textLines: ['S1'] }],
    };

    const renderDir = prepareDeckRenderDir(rootDir, 'deck-healthy');
    writeFileSync(join(renderDir, formatSlideFilename(0, 'png')), Buffer.from('PNG'));

    const healthyDeck: PptxPresentation = {
      id: 'deck-healthy',
      title: 'Saudável',
      filename: 'culto.pptx',
      format: 'PPTX',
      filePath: deckFile,
      createdAt: 1,
      renderedAt: 2,
      renderEngine: 'libreoffice_pdf',
      slides: [{ index: 0, title: 'S1', textLines: ['S1'], imageUrl: '/api/pptx/slides/deck-healthy/0' }],
    };

    const fallbackDeck: PptxPresentation = {
      id: 'deck-fallback',
      title: 'Fallback',
      filename: 'culto.pptx',
      format: 'PPTX',
      filePath: deckFile,
      createdAt: 1,
      renderedAt: 2,
      renderEngine: 'text_fallback',
      slides: [{ index: 0, title: 'S1', textLines: ['S1'], imageUrl: '/api/pptx/slides/deck-fallback/0' }],
    };

    const fakeRepo = {
      getFilesDirectory: () => rootDir,
      listAll: () => [missingRenderedAt, healthyDeck, fallbackDeck],
    } as unknown as PptxRepository;

    const pending = findDecksNeedingRerender(fakeRepo, { hasRealPptxRenderer: true });
    expect(pending.map(deck => deck.id)).toEqual(['deck-no-date', 'deck-fallback']);

    const fallbackNoImages: PptxPresentation = {
      ...fallbackDeck,
      id: 'deck-fallback-no-img',
      slides: [{ index: 0, title: 'S1', textLines: ['S1'] }],
    };
    const noEngineRepo = {
      getFilesDirectory: () => rootDir,
      listAll: () => [healthyDeck, fallbackNoImages],
    } as unknown as PptxRepository;
    expect(findDecksNeedingRerender(noEngineRepo, { hasRealPptxRenderer: false })).toEqual([]);
  });
});

describe('syncPptxLibraryFromDisk', () => {
  it('renderiza novos decks descobertos e decks existentes pendentes', async () => {
    const rootDir = createTempDir();
    const newPdfPath = join(rootDir, 'novo.pdf');
    const existingPdfPath = join(rootDir, 'existente.pdf');
    writeFileSync(newPdfPath, Buffer.from('%PDF-1.4'));
    writeFileSync(existingPdfPath, Buffer.from('%PDF-1.4'));

    const decks: PptxPresentation[] = [
      {
        id: 'existing-unrendered',
        title: 'Existente',
        filename: 'existente.pdf',
        format: 'PDF',
        filePath: existingPdfPath,
        createdAt: 1,
        slides: [{ index: 0, title: 'Slide 1', textLines: ['Slide 1'] }],
      },
    ];

    const fakeRepo = {
      getFilesDirectory: () => rootDir,
      listAll: () => decks,
      savePresentation: (deck: PptxPresentation) => {
        decks.push(deck);
        return deck;
      },
    } as unknown as PptxRepository;

    const renderedIds: string[] = [];
    const result = await syncPptxLibraryFromDisk(fakeRepo, async deck => {
      renderedIds.push(deck.id);
      return { ...deck, renderedAt: Date.now() };
    });

    expect(result.created.length).toBe(1);
    expect(renderedIds).toContain('existing-unrendered');
    expect(renderedIds.length).toBe(2);
  });
});
