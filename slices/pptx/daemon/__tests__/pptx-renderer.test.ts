import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';
import { persistDataUrlSlidesToDisk, resolveDeckRenderDir, resolveRenderedSlideFile } from '../pptx-render-storage';
import { enqueuePptxRenderTask } from '../pptx-renderer';
import { PptxRepository } from '../pptx-repository';
import { handlePptxRoutes } from '../routes/pptx-router';

const TINY_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('PPTX Render Storage, Security & Queue', () => {
  let tempDir = '';
  let TEST_JSON = '';
  let TEST_FILES_DIR = '';

  beforeAll(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'cordis-pptx-render-'));
    TEST_JSON = join(tempDir, 'renderer-decks.json');
    TEST_FILES_DIR = join(tempDir, 'files');
  });

  afterAll(() => {
    if (tempDir && existsSync(tempDir)) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('persists data URLs to .renders and hides .renders from listFolders()', () => {
    const repository = new PptxRepository(TEST_JSON, TEST_FILES_DIR);
    repository.createFolder('Culto');

    const saved = repository.savePresentation({
      id: 'deck_pdf_1',
      title: 'Esboço PDF',
      filename: 'esboco.pdf',
      format: 'PDF',
      renderEngine: 'pdfjs_client',
      renderedAt: 123456,
      slides: [
        {
          index: 0,
          title: 'Slide 1',
          textLines: ['Introdução'],
          imageUrl: `data:image/png;base64,${TINY_PNG_BASE64}`,
        },
      ],
      createdAt: Date.now(),
    });

    expect(saved.slides[0]?.imageUrl).toBe('/api/pptx/slides/deck_pdf_1/0?v=123456');
    expect(repository.listFolders()).toEqual(['Culto']);

    const resolved = resolveRenderedSlideFile(TEST_FILES_DIR, 'deck_pdf_1', 0);
    expect(resolved).not.toBeNull();
    expect(resolved?.mimeType).toBe('image/png');
  });

  it('rejects path traversal and invalid deck identifiers', () => {
    expect(() => resolveDeckRenderDir(TEST_FILES_DIR, '../escape')).toThrow();
    expect(() => resolveRenderedSlideFile(TEST_FILES_DIR, '../../etc/passwd', 0)).toThrow();
    expect(resolveRenderedSlideFile(TEST_FILES_DIR, 'deck_pdf_1', -1)).toBeNull();
    expect(resolveRenderedSlideFile(TEST_FILES_DIR, 'deck_pdf_1', 99)).toBeNull();
  });

  it('removes .renders/<deckId> when deleting a presentation or folder', () => {
    const repository = new PptxRepository(TEST_JSON, TEST_FILES_DIR);
    const slides = persistDataUrlSlidesToDisk(
      TEST_FILES_DIR,
      'deck_cleanup_a',
      [{ index: 0, title: 'A', textLines: ['A'], imageUrl: `data:image/png;base64,${TINY_PNG_BASE64}` }],
      10,
    );
    repository.savePresentation({
      id: 'deck_cleanup_a',
      title: 'Cleanup A',
      filename: 'a.pdf',
      format: 'PDF',
      slides,
      createdAt: Date.now(),
    });
    const dirA = resolveDeckRenderDir(TEST_FILES_DIR, 'deck_cleanup_a');
    expect(existsSync(dirA)).toBe(true);
    repository.deletePresentations(['deck_cleanup_a']);
    expect(existsSync(dirA)).toBe(false);

    repository.createFolder('PastaTemp');
    const dirB = resolveDeckRenderDir(TEST_FILES_DIR, 'deck_cleanup_b');
    mkdirSync(dirB, { recursive: true });
    writeFileSync(join(dirB, 'slide-000.png'), Buffer.from(TINY_PNG_BASE64, 'base64'));
    repository.savePresentation({
      id: 'deck_cleanup_b',
      title: 'Cleanup B',
      filename: 'b.pdf',
      folder: 'PastaTemp',
      format: 'PDF',
      slides: [{ index: 0, title: 'B', textLines: ['B'] }],
      createdAt: Date.now(),
    });
    expect(repository.deleteFolder('PastaTemp')).toBe(true);
    expect(existsSync(dirB)).toBe(false);
  });

  it('serves rendered slide image bytes via GET /api/pptx/slides/:deckId/:slideIndex', async () => {
    const repository = new PptxRepository(TEST_JSON, TEST_FILES_DIR);
    const context = { pptxRepo: repository } as unknown as ApiContext;

    const url = new URL('http://localhost:4040/api/pptx/slides/deck_pdf_1/0');
    const request = new Request(url.toString(), { method: 'GET' });
    const response = await handlePptxRoutes(request, url, context);

    expect(response).not.toBeNull();
    expect(response?.status).toBe(200);
    expect(response?.headers.get('Content-Type')).toBe('image/png');
    expect(response?.headers.get('Cache-Control')).toContain('immutable');
    const bytes = new Uint8Array(await response!.arrayBuffer());
    expect(bytes.byteLength).toBeGreaterThan(0);

    const missingUrl = new URL('http://localhost:4040/api/pptx/slides/deck_pdf_1/42');
    const missingResponse = await handlePptxRoutes(new Request(missingUrl.toString()), missingUrl, context);
    expect(missingResponse?.status).toBe(404);
  });

  it('serializes concurrent render tasks with max concurrency of 1', async () => {
    let activeCount = 0;
    let maxActive = 0;

    const runTask = () =>
      enqueuePptxRenderTask(async () => {
        activeCount += 1;
        maxActive = Math.max(maxActive, activeCount);
        await Bun.sleep(20);
        activeCount -= 1;
        return maxActive;
      });

    await Promise.all([runTask(), runTask(), runTask()]);
    expect(maxActive).toBe(1);
  });
});
