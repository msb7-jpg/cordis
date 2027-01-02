/**
 * @module slices/pptx/daemon/__tests__/pptx-integration.test
 * @description Testes de integração para detecção de slides já renderizados vs pendentes, re-render e transições de progresso.
 */

import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { PptxPresentation, PptxRenderProgress } from '../../contracts/pptx-contracts';
import { findDecksNeedingRerender } from '../pptx-disk-scanner';
import {
  getPptxRenderProgressSnapshot,
  renderDeckSlidesCoordinated,
  setPptxRenderProgressPublisher,
} from '../pptx-render-coordinator';
import { formatSlideFilename, resolveRenderedSlideFile } from '../pptx-render-storage';
import { PptxRepository } from '../pptx-repository';

function createTempDeckFile(filesDir: string, filename: string): string {
  const filePath = join(filesDir, filename);
  writeFileSync(filePath, Buffer.from('PK\x03\x04mock-pptx'));
  return filePath;
}

describe('PPTX Integration: Rendered vs Unrendered & Coordinator Lifecycle', () => {
  let tempDir = '';
  let filesDir = '';
  let pptxRepo: PptxRepository;

  beforeAll(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'cordis-pptx-integration-'));
    filesDir = join(tempDir, 'files');
    mkdirSync(filesDir, { recursive: true });
    pptxRepo = new PptxRepository(join(tempDir, 'pptx-decks.json'), filesDir);
  });

  afterAll(() => {
    setPptxRenderProgressPublisher(null);
    if (tempDir && existsSync(tempDir)) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('reconhece slide já renderizado em disco e diferencia de deck pendente/text_fallback', () => {
    const renderedId = 'deck-rendered-ok';
    const renderedPath = createTempDeckFile(filesDir, 'culto-renderizado.pptx');
    const renderedDir = join(filesDir, '.renders', renderedId);
    mkdirSync(renderedDir, { recursive: true });
    writeFileSync(join(renderedDir, formatSlideFilename(0, 'png')), Buffer.from('fake-png-0'));

    const renderedDeck: PptxPresentation = {
      id: renderedId,
      title: 'Culto Renderizado',
      filename: 'culto-renderizado.pptx',
      format: 'PPTX',
      folder: '',
      filePath: renderedPath,
      renderEngine: 'libreoffice_pdf',
      renderedAt: Date.now(),
      createdAt: Date.now(),
      slides: [
        {
          index: 0,
          title: 'Slide 1',
          textLines: ['Bem-vindos'],
          imageUrl: `/api/pptx/slides/${renderedId}/0`,
        },
      ],
    };

    const fallbackPath = createTempDeckFile(filesDir, 'culto-fallback.pptx');
    const fallbackDeck: PptxPresentation = {
      id: 'deck-fallback-pending',
      title: 'Culto Fallback',
      filename: 'culto-fallback.pptx',
      format: 'PPTX',
      folder: '',
      filePath: fallbackPath,
      renderEngine: 'text_fallback',
      createdAt: Date.now(),
      slides: [{ index: 0, title: 'Slide 1', textLines: ['Texto puro'] }],
    };

    pptxRepo.savePresentation(renderedDeck);
    pptxRepo.savePresentation(fallbackDeck);

    const resolvedSlide0 = resolveRenderedSlideFile(filesDir, renderedId, 0);
    expect(resolvedSlide0).not.toBeNull();
    expect(resolvedSlide0?.mimeType).toBe('image/png');
    expect(resolveRenderedSlideFile(filesDir, 'deck-fallback-pending', 0)).toBeNull();

    const pendingWithEngine = findDecksNeedingRerender(pptxRepo, {
      hasRealPptxRenderer: true,
      hasRealPdfRenderer: true,
    });
    const pendingIds = pendingWithEngine.map(deck => deck.id);
    expect(pendingIds).toContain('deck-fallback-pending');
    expect(pendingIds).not.toContain(renderedId);
  });

  it('emite transições de progresso (rendering -> completed -> idle) ao coordenar deck', async () => {
    const events: PptxRenderProgress[] = [];
    setPptxRenderProgressPublisher(progress => {
      events.push(progress);
    });

    const deckPath = createTempDeckFile(filesDir, 'culto-lifecycle.pptx');
    const saved = pptxRepo.savePresentation({
      id: 'deck-lifecycle',
      title: 'Culto Lifecycle',
      filename: 'culto-lifecycle.pptx',
      format: 'PPTX',
      folder: '',
      filePath: deckPath,
      renderEngine: 'text_fallback',
      createdAt: Date.now(),
      slides: [{ index: 0, title: 'Slide 1', textLines: ['Abertura'] }],
    });

    await renderDeckSlidesCoordinated(pptxRepo, saved, { forceRefreshCapabilities: false });

    expect(events.length).toBeGreaterThanOrEqual(3);
    expect(events[0]?.status).toBe('rendering');
    expect(events[0]?.activeDeckId).toBe('deck-lifecycle');
    expect(events.some(event => event.status === 'completed')).toBe(true);
    expect(events[events.length - 1]?.status).toBe('idle');

    const finalSnapshot = getPptxRenderProgressSnapshot();
    expect(finalSnapshot.status).toBe('idle');
    expect(finalSnapshot.activeDeckId).toBeNull();
    expect(finalSnapshot.queueRemaining).toBe(0);
  });
});
