import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FsmEngine } from '@cordis/core';
import { LiturgyRepository } from '../liturgy-repository';
import { handleLiturgyRoutes } from '../routes/liturgy-router';
import { OPERATOR_SESSION_HEADER } from '../../../../apps/daemon/src/api/cli-access-guard';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';

const TEST_SESSION_NONCE = 'test-ui-session-nonce';

describe('Liturgy Router (daemon)', () => {
  let tempDir = '';
  let testFilePath = '';
  let fsm: FsmEngine;
  let liturgyRepo: LiturgyRepository;
  let fakeContext: ApiContext;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'cordis-liturgy-router-'));
    testFilePath = join(tempDir, 'culto.json');
    fsm = new FsmEngine();
    liturgyRepo = new LiturgyRepository(testFilePath);
    fakeContext = {
      fsm,
      liturgyRepo,
      operatorSessionNonce: TEST_SESSION_NONCE,
    } as unknown as ApiContext;
  });

  afterEach(() => {
    if (tempDir && existsSync(tempDir)) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('GET /api/liturgy/current retorna o roteiro ativo', async () => {
    const request = new Request('http://localhost:4040/api/liturgy/current');
    const url = new URL(request.url);
    const response = await handleLiturgyRoutes(request, url, fakeContext);

    expect(response?.status).toBe(200);

    const payload = (await response?.json()) as { ok: boolean; data: { title: string; items: unknown[] } };
    expect(payload.ok).toBe(true);
    expect(typeof payload.data.title).toBe('string');
    expect(payload.data.title.length).toBeGreaterThan(0);
    expect(Array.isArray(payload.data.items)).toBe(true);
  });

  it('POST /api/liturgy/quick-text bloqueia mutação sem nonce de sessão nem CLI habilitada', async () => {
    const request = new Request('http://localhost:4040/api/liturgy/quick-text', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Bloqueado', text: 'Sem autorização' }),
    });
    const response = await handleLiturgyRoutes(request, new URL(request.url), fakeContext);
    expect(response?.status).toBe(403);
  });

  it('POST /api/liturgy/quick-text rejeita texto vazio com 400', async () => {
    const request = new Request('http://localhost:4040/api/liturgy/quick-text', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', [OPERATOR_SESSION_HEADER]: TEST_SESSION_NONCE },
      body: JSON.stringify({ title: 'Vazio', text: '   ' }),
    });
    const response = await handleLiturgyRoutes(request, new URL(request.url), fakeContext);
    expect(response?.status).toBe(400);
  });

  it('POST /api/liturgy/quick-text dispara texto avulso na FSM', async () => {
    const request = new Request('http://localhost:4040/api/liturgy/quick-text', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', [OPERATOR_SESSION_HEADER]: TEST_SESSION_NONCE },
      body: JSON.stringify({
        title: 'Recado Pastoral',
        text: 'Atenção pais das crianças da salinha 2.',
        category: 'ALERT',
      }),
    });
    const url = new URL(request.url);
    const response = await handleLiturgyRoutes(request, url, fakeContext);

    expect(response?.status).toBe(200);
    const payload = (await response?.json()) as { ok: boolean; data: { lines: string[] } };
    expect(payload.ok).toBe(true);
    expect(payload.data.lines).toContain('Atenção pais das crianças da salinha 2.');

    const screenState = fsm.getState();
    expect(screenState.foreground.title).toBe('Recado Pastoral');
    expect(screenState.foreground.content).toContain('Atenção pais das crianças da salinha 2.');
  });

  it('POST /api/liturgy/item adiciona novo item e DELETE remove pelo ID', async () => {
    const newItem = {
      id: 'test-hitem-custom',
      type: 'TEXT',
      title: 'Momento de Intercessão',
      content: ['Oremos pelos enfermos e missionários.'],
      category: 'PASTORAL_NOTE',
    };

    const addRequest = new Request('http://localhost:4040/api/liturgy/item', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', [OPERATOR_SESSION_HEADER]: TEST_SESSION_NONCE },
      body: JSON.stringify({ item: newItem }),
    });
    const addResponse = await handleLiturgyRoutes(addRequest, new URL(addRequest.url), fakeContext);
    expect(addResponse?.status).toBe(200);
    expect(liturgyRepo.getCurrentLiturgy().items.some(item => item.id === 'test-hitem-custom')).toBe(true);

    const delRequest = new Request('http://localhost:4040/api/liturgy/item/test-hitem-custom', {
      method: 'DELETE',
      headers: { [OPERATOR_SESSION_HEADER]: TEST_SESSION_NONCE },
    });
    const delResponse = await handleLiturgyRoutes(delRequest, new URL(delRequest.url), fakeContext);
    expect(delResponse?.status).toBe(200);
    expect(liturgyRepo.getCurrentLiturgy().items.some(item => item.id === 'test-hitem-custom')).toBe(false);
  });

  it('POST /api/liturgy/quick-text despacha mode TEXT para exibição no projetor e broadcast', async () => {
    const quickRequest = new Request('http://localhost:4040/api/liturgy/quick-text', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', [OPERATOR_SESSION_HEADER]: TEST_SESSION_NONCE },
      body: JSON.stringify({
        title: 'Aviso Urgente',
        text: 'Placa ABC-1234 favor mover o veículo',
      }),
    });
    const quickResponse = await handleLiturgyRoutes(quickRequest, new URL(quickRequest.url), fakeContext);

    expect(quickResponse?.status).toBe(200);
    expect(fsm.getState().mode).toBe('TEXT');
    expect(fsm.getState().foreground.content).toContain('Placa ABC-1234 favor mover o veículo');
  });

  it('POST /api/liturgy/quick-text divide múltiplos slides e adiciona ao roteiro quando addToLiturgy=true', async () => {
    const quickRequest = new Request('http://localhost:4040/api/liturgy/quick-text', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', [OPERATOR_SESSION_HEADER]: TEST_SESSION_NONCE },
      body: JSON.stringify({
        title: 'Avisos',
        text: 'Slide 1 linha A\nSlide 1 linha B\n\nSlide 2 único',
        category: 'ANNOUNCEMENT',
        addToLiturgy: true,
      }),
    });
    const quickResponse = await handleLiturgyRoutes(quickRequest, new URL(quickRequest.url), fakeContext);

    expect(quickResponse?.status).toBe(200);
    expect(fsm.getState().mode).toBe('TEXT');
    expect(fsm.getState().foreground.totalSlides).toBe(2);
    expect(fsm.getState().foreground.slides?.[1]?.content).toEqual(['Slide 2 único']);
    expect(liturgyRepo.getCurrentLiturgy().items.some(item => item.title === 'Avisos' && item.type === 'TEXT')).toBe(
      true,
    );
  });
});
