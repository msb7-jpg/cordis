/**
 * @module slices/pptx/daemon/__tests__/pptx-router-and-coordinator.test
 * @description Testes das rotas REST `/api/pptx/*` e do snapshot de progresso do coordenador (happy, sad e edge).
 */

import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';
import { PptxRepository } from '../pptx-repository';
import { getPptxRenderProgressSnapshot } from '../pptx-render-coordinator';
import { handlePptxRoutes } from '../routes/pptx-router';

function createStubContext(pptxRepo: PptxRepository): ApiContext {
  return { pptxRepo } as ApiContext;
}

describe('PPTX Router & Render Coordinator Snapshot', () => {
  let tempDir = '';
  let pptxRepo: PptxRepository;
  let context: ApiContext;

  beforeAll(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'cordis-pptx-router-'));
    pptxRepo = new PptxRepository(join(tempDir, 'pptx-decks.json'), join(tempDir, 'files'));
    context = createStubContext(pptxRepo);
  });

  afterAll(() => {
    if (tempDir && existsSync(tempDir)) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('retorna snapshot idle quando nenhuma renderização está em execução', () => {
    const snapshot = getPptxRenderProgressSnapshot();
    expect(snapshot.status).toBe('idle');
    expect(snapshot.activeDeckId).toBeNull();
    expect(snapshot.queuedDeckIds).toEqual([]);
    expect(snapshot.queueRemaining).toBe(0);
  });

  it('POST /api/pptx/rescan retorna decks, folders e snapshot progress (happy)', async () => {
    const request = new Request('http://localhost/api/pptx/rescan', { method: 'POST', body: '{}' });
    const response = await handlePptxRoutes(request, new URL(request.url), context);
    expect(response?.status).toBe(200);

    const payload = (await response?.json()) as {
      ok: boolean;
      data: { decks: unknown[]; folders: string[]; queuedIds: string[]; total: number; progress: { status: string } };
    };
    expect(payload.ok).toBe(true);
    expect(Array.isArray(payload.data.decks)).toBe(true);
    expect(Array.isArray(payload.data.folders)).toBe(true);
    expect(payload.data.progress.status).toBeDefined();
  });

  it('POST /api/pptx/ingest sem fileBase64 nem presentation retorna 400 (sad)', async () => {
    const request = new Request('http://localhost/api/pptx/ingest', {
      method: 'POST',
      body: JSON.stringify({ filename: 'vazio.pptx' }),
    });
    const response = await handlePptxRoutes(request, new URL(request.url), context);
    expect(response?.status).toBe(400);
  });

  it('POST /api/pptx/rerender valida id obrigatório (400) e deck inexistente (404)', async () => {
    const missingIdReq = new Request('http://localhost/api/pptx/rerender', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    const missingIdRes = await handlePptxRoutes(missingIdReq, new URL(missingIdReq.url), context);
    expect(missingIdRes?.status).toBe(400);

    const notFoundReq = new Request('http://localhost/api/pptx/rerender', {
      method: 'POST',
      body: JSON.stringify({ id: 'deck-inexistente' }),
    });
    const notFoundRes = await handlePptxRoutes(notFoundReq, new URL(notFoundReq.url), context);
    expect(notFoundRes?.status).toBe(404);
  });

  it('POST /api/pptx/rerender-batch aceita mode all e payload vazio com fallback para pending (202)', async () => {
    const allReq = new Request('http://localhost/api/pptx/rerender-batch', {
      method: 'POST',
      body: JSON.stringify({ mode: 'all' }),
    });
    const allRes = await handlePptxRoutes(allReq, new URL(allReq.url), context);
    expect(allRes?.status).toBe(202);

    const fallbackReq = new Request('http://localhost/api/pptx/rerender-batch', {
      method: 'POST',
      body: '{}',
    });
    const fallbackRes = await handlePptxRoutes(fallbackReq, new URL(fallbackReq.url), context);
    expect(fallbackRes?.status).toBe(202);
  });

  it('GET /api/pptx/:id inexistente e slide inexistente retornam 404 (sad)', async () => {
    const deckReq = new Request('http://localhost/api/pptx/deck-nao-existe', { method: 'GET' });
    const deckRes = await handlePptxRoutes(deckReq, new URL(deckReq.url), context);
    expect(deckRes?.status).toBe(404);

    const slideReq = new Request('http://localhost/api/pptx/slides/deck-nao-existe/0', { method: 'GET' });
    const slideRes = await handlePptxRoutes(slideReq, new URL(slideReq.url), context);
    expect(slideRes?.status).toBe(404);
  });

  it('GET /api/pptx/slides com path traversal codificado retorna 400 (security edge)', async () => {
    const traversalReq = new Request('http://localhost/api/pptx/slides/..%2F..%2Fsecret/0', { method: 'GET' });
    const traversalRes = await handlePptxRoutes(traversalReq, new URL(traversalReq.url), context);
    expect(traversalRes?.status).toBe(400);
  });
});
