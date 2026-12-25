import { describe, it, expect } from 'bun:test';
import { FsmEngine } from '@cordis/core';
import { LiturgyRepository } from '../liturgy-repository';
import { handleLiturgyRoutes } from '../routes/liturgy-router';
import { existsSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';
import { OPERATOR_SESSION_HEADER } from '../../../../apps/daemon/src/api/cli-access-guard';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';

const TEST_SESSION_NONCE = 'test-ui-session-nonce';

describe('Liturgy Router (daemon)', () => {
  const testFilePath = resolve(import.meta.dir, 'router-test-culto.json');
  const fsm = new FsmEngine();
  const liturgyRepo = new LiturgyRepository(testFilePath);

  const fakeContext = {
    fsm,
    liturgyRepo,
    operatorSessionNonce: TEST_SESSION_NONCE,
  } as unknown as ApiContext;

  it('GET /api/liturgy/current retorna o roteiro ativo', async () => {
    const request = new Request('http://localhost:4040/api/liturgy/current');
    const url = new URL(request.url);
    const response = await handleLiturgyRoutes(request, url, fakeContext);

    expect(response).toBeDefined();
    expect(response?.status).toBe(200);

    const payload = (await response?.json()) as { ok: boolean; data: { title: string; items: unknown[] } };
    expect(payload.ok).toBe(true);
    expect(payload.data.title).toBeDefined();
    expect(Array.isArray(payload.data.items)).toBe(true);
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
    // 1. Adicionar item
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
    const addUrl = new URL(addRequest.url);
    const addResponse = await handleLiturgyRoutes(addRequest, addUrl, fakeContext);

    expect(addResponse?.status).toBe(200);

    // 2. Remover item
    const delRequest = new Request('http://localhost:4040/api/liturgy/item/test-hitem-custom', {
      method: 'DELETE',
      headers: { [OPERATOR_SESSION_HEADER]: TEST_SESSION_NONCE },
    });
    const delUrl = new URL(delRequest.url);
    const delResponse = await handleLiturgyRoutes(delRequest, delUrl, fakeContext);

    expect(delResponse?.status).toBe(200);

    if (existsSync(testFilePath)) {
      unlinkSync(testFilePath);
    }
  });

  it('POST /api/liturgy/quick-text despacha mode TEXT para exibição no projetor e broadcast', async () => {
    const dispatchedCommands: Array<{ type: string; mode?: string }> = [];
    const fakeContext = {
      liturgyRepo: new LiturgyRepository(testFilePath),
      operatorSessionNonce: TEST_SESSION_NONCE,
      fsm: {
        dispatch: (command: { type: string; mode?: string }) => {
          dispatchedCommands.push(command);
        },
      },
    } as unknown as ApiContext;

    const quickRequest = new Request('http://localhost:4040/api/liturgy/quick-text', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', [OPERATOR_SESSION_HEADER]: TEST_SESSION_NONCE },
      body: JSON.stringify({
        title: 'Aviso Urgente',
        text: 'Placa ABC-1234 favor mover o veículo',
      }),
    });
    const quickUrl = new URL(quickRequest.url);
    const quickResponse = await handleLiturgyRoutes(quickRequest, quickUrl, fakeContext);

    expect(quickResponse?.status).toBe(200);
    expect(dispatchedCommands.length).toBe(1);
    expect(dispatchedCommands[0]?.type).toBe('PRESENT_ITEM');
    expect(dispatchedCommands[0]?.mode).toBe('TEXT');

    if (existsSync(testFilePath)) {
      unlinkSync(testFilePath);
    }
  });

  it('POST /api/liturgy/quick-text divide múltiplos slides e adiciona ao roteiro quando addToLiturgy=true', async () => {
    const dispatchedCommands: Array<{
      type: string;
      mode?: string;
      foreground?: { totalSlides?: number; slides?: Array<{ content: string[] }> };
    }> = [];
    const repo = new LiturgyRepository(testFilePath);
    const localContext = {
      liturgyRepo: repo,
      operatorSessionNonce: TEST_SESSION_NONCE,
      fsm: {
        dispatch: (command: (typeof dispatchedCommands)[number]) => {
          dispatchedCommands.push(command);
        },
      },
    } as unknown as ApiContext;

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
    const quickResponse = await handleLiturgyRoutes(quickRequest, new URL(quickRequest.url), localContext);

    expect(quickResponse?.status).toBe(200);
    expect(dispatchedCommands[0]?.mode).toBe('TEXT');
    expect(dispatchedCommands[0]?.foreground?.totalSlides).toBe(2);
    expect(dispatchedCommands[0]?.foreground?.slides?.[1]?.content).toEqual(['Slide 2 único']);
    expect(repo.getCurrentLiturgy().items.some(item => item.title === 'Avisos' && item.type === 'TEXT')).toBe(true);

    if (existsSync(testFilePath)) {
      unlinkSync(testFilePath);
    }
  });
});
