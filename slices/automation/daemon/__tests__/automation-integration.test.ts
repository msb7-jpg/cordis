/**
 * @module slices/automation/daemon/__tests__/automation-integration.test
 * @description Testes de integração ponta a ponta para `SWITCH`, condições de fundo, `ON_BACKGROUND_CHANGE` e webhooks HTTP reais.
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FsmEngine, INITIAL_SCREEN_STATE, type ScreenState } from '@cordis/core';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';
import { bindFsmLifecycle } from '../../../../apps/daemon/src/fsm-lifecycle';
import type { ActionNotifyPayload, AutomationGraph } from '../../contracts/automation-contracts';
import { AutomationRepository } from '../automation-repository';
import { DagRunner } from '../dag-runner';
import { handleAutomationRoutes } from '../routes/automation-router';

interface RecordedHttpCall {
  method: string;
  pathname: string;
  contentType: string | null;
  customHeader: string | null;
  body: string;
}

function buildSongState(backgroundSource: string, title = 'Grande é o Senhor'): ScreenState {
  return {
    ...INITIAL_SCREEN_STATE,
    mode: 'SONG',
    activeItemId: 'song-1',
    foreground: {
      ...INITIAL_SCREEN_STATE.foreground,
      title,
      content: ['Grande é o Senhor'],
      slideIndex: 0,
      totalSlides: 1,
    },
    background: {
      type: 'video',
      source: backgroundSource,
      loop: true,
      muted: true,
    },
  };
}

describe('Automation Integration (SWITCH + backgroundName + HTTP webhooks)', () => {
  let tempDir = '';
  let mockServer: ReturnType<typeof Bun.serve> | null = null;
  let baseUrl = '';
  let receivedCalls: RecordedHttpCall[] = [];

  beforeAll(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'cordis-auto-int-'));
    mockServer = Bun.serve({
      port: 0,
      async fetch(request) {
        const url = new URL(request.url);
        if (url.pathname === '/slow') {
          await new Promise(resolve => setTimeout(resolve, 250));
          return new Response('late', { status: 200 });
        }
        const body = await request.text();
        receivedCalls.push({
          method: request.method,
          pathname: url.pathname,
          contentType: request.headers.get('content-type'),
          customHeader: request.headers.get('x-cordis-test'),
          body,
        });
        if (url.pathname === '/fail') {
          return new Response('erro interno simulado', { status: 500 });
        }
        return Response.json({ ok: true, scene: url.pathname });
      },
    });
    baseUrl = `http://127.0.0.1:${mockServer.port}`;
  });

  beforeEach(() => {
    receivedCalls = [];
  });

  afterAll(() => {
    mockServer?.stop(true);
    if (tempDir) rmSync(tempDir, { recursive: true, force: true });
  });

  function createColorSwitchGraph(): AutomationGraph {
    return {
      version: 1,
      enabled: true,
      obsConnection: { host: 'localhost', port: 4455, autoReconnect: true },
      lumikitConnection: { host: 'localhost', port: 5000 },
      nodes: [
        {
          id: 'trig-item',
          kind: 'TRIGGER',
          label: 'Nova Música',
          position: { x: 0, y: 0 },
          triggerConfig: { type: 'ON_ITEM_SELECT' },
        },
        {
          id: 'sw-color',
          kind: 'SWITCH',
          label: 'Cor do Fundo',
          position: { x: 200, y: 0 },
          switchConfig: {
            field: 'backgroundName',
            cases: [
              { id: 'blue', label: 'Azul', operator: 'contains', value: 'azul' },
              { id: 'gold', label: 'Dourado', operator: 'contains', value: 'dourado' },
              { id: 'blue-dup', label: 'Azul 2', operator: 'contains', value: 'worship' },
            ],
          },
        },
        {
          id: 'http-blue',
          kind: 'ACTION_HTTP',
          label: 'Cena Azul',
          position: { x: 420, y: -60 },
          actionHttpConfig: {
            url: `${baseUrl}/scene/12`,
            method: 'POST',
            headers: { 'x-cordis-test': 'lumikit-blue' },
            body: JSON.stringify({ sceneId: 12 }),
            timeoutMs: 500,
          },
        },
        {
          id: 'http-gold',
          kind: 'ACTION_HTTP',
          label: 'Cena Dourado',
          position: { x: 420, y: 20 },
          actionHttpConfig: {
            url: `${baseUrl}/scene/15`,
            method: 'POST',
            timeoutMs: 500,
          },
        },
        {
          id: 'http-dup',
          kind: 'ACTION_HTTP',
          label: 'Não deve rodar',
          position: { x: 420, y: 100 },
          actionHttpConfig: {
            url: `${baseUrl}/scene/99`,
            method: 'POST',
            timeoutMs: 500,
          },
        },
        {
          id: 'http-default',
          kind: 'ACTION_HTTP',
          label: 'Cena Padrão',
          position: { x: 420, y: 180 },
          actionHttpConfig: {
            url: `${baseUrl}/scene/default`,
            method: 'POST',
            timeoutMs: 500,
          },
        },
      ],
      edges: [
        { id: 'e-1', source: 'trig-item', target: 'sw-color', conditionOutcome: 'always' },
        { id: 'e-blue', source: 'sw-color', target: 'http-blue', conditionOutcome: 'always', switchCaseId: 'blue' },
        { id: 'e-gold', source: 'sw-color', target: 'http-gold', conditionOutcome: 'always', switchCaseId: 'gold' },
        {
          id: 'e-dup',
          source: 'sw-color',
          target: 'http-dup',
          conditionOutcome: 'always',
          switchCaseId: 'blue-dup',
        },
        {
          id: 'e-def',
          source: 'sw-color',
          target: 'http-default',
          conditionOutcome: 'always',
          switchCaseId: 'default',
        },
      ],
    };
  }

  it('resolve backgroundName e dispara POST real (first-match-wins) gravando headers e body', async () => {
    const repo = new AutomationRepository(join(tempDir, 'auto-switch.json'));
    repo.save(createColorSwitchGraph());
    const mediaNames = new Map<string, string>([['media-123', 'fundo-azul-worship.mp4']]);
    const runner = new DagRunner(repo, null, null, null, source => {
      const id = source.replace('/api/media/stream/', '');
      return mediaNames.get(id) ?? id;
    });

    const result = await runner.executeTrigger('ON_ITEM_SELECT', {
      triggerType: 'ON_ITEM_SELECT',
      state: buildSongState('/api/media/stream/media-123'),
    });

    expect(result.errors).toBe(0);
    expect(receivedCalls).toHaveLength(1);
    expect(receivedCalls[0]).toEqual({
      method: 'POST',
      pathname: '/scene/12',
      contentType: 'application/json',
      customHeader: 'lumikit-blue',
      body: JSON.stringify({ sceneId: 12 }),
    });

    const switchStep = result.steps.find(step => step.nodeId === 'sw-color');
    expect(switchStep?.output?.matchedCaseId).toBe('blue');
    expect(switchStep?.output?.actualValue).toBe('fundo-azul-worship.mp4');
    expect(runner.getHistory()[0]?.status).toBe('success');
  });

  it('faz roteamento para regra intermediária, fallback default e tolera ID de mídia ausente', async () => {
    const repo = new AutomationRepository(join(tempDir, 'auto-default.json'));
    repo.save(createColorSwitchGraph());
    const runner = new DagRunner(repo, null, null, null, source => source.replace('/api/media/stream/', ''));

    await runner.executeTrigger('ON_ITEM_SELECT', {
      triggerType: 'ON_ITEM_SELECT',
      state: buildSongState('/api/media/stream/bg-dourado-suave'),
    });
    expect(receivedCalls.map(call => call.pathname)).toEqual(['/scene/15']);

    receivedCalls = [];
    const fallbackResult = await runner.executeTrigger('ON_ITEM_SELECT', {
      triggerType: 'ON_ITEM_SELECT',
      state: buildSongState('/api/media/stream/id-inexistente'),
    });
    expect(receivedCalls.map(call => call.pathname)).toEqual(['/scene/default']);
    expect(fallbackResult.steps.find(step => step.nodeId === 'sw-color')?.output?.matchedCaseId).toBe('default');
  });

  it('dispara ON_BACKGROUND_CHANGE apenas quando o fundo realmente muda na FSM', async () => {
    const repo = new AutomationRepository(join(tempDir, 'auto-bg-change.json'));
    repo.save({
      version: 1,
      enabled: true,
      obsConnection: { host: 'localhost', port: 4455, autoReconnect: true },
      lumikitConnection: { host: 'localhost', port: 5000 },
      nodes: [
        {
          id: 'trig-bg',
          kind: 'TRIGGER',
          label: 'Troca de Fundo',
          position: { x: 0, y: 0 },
          triggerConfig: { type: 'ON_BACKGROUND_CHANGE' },
        },
        {
          id: 'http-bg',
          kind: 'ACTION_HTTP',
          label: 'Notificar Luz',
          position: { x: 200, y: 0 },
          actionHttpConfig: { url: `${baseUrl}/bg-changed`, method: 'POST', timeoutMs: 500 },
        },
      ],
      edges: [{ id: 'e-bg', source: 'trig-bg', target: 'http-bg', conditionOutcome: 'always' }],
    });

    const fsm = new FsmEngine();
    const runner = new DagRunner(repo);
    const noop = () => undefined;
    bindFsmLifecycle({
      fsm,
      songRepo: { getById: () => undefined } as unknown as Parameters<typeof bindFsmLifecycle>[0]['songRepo'],
      songHistoryRepo: { recordPlay: noop } as unknown as Parameters<typeof bindFsmLifecycle>[0]['songHistoryRepo'],
      dagRunner: runner,
      logger: { error: noop, debug: noop, info: noop, warn: noop } as unknown as Parameters<
        typeof bindFsmLifecycle
      >[0]['logger'],
    });

    fsm.dispatch({ type: 'SET_BACKGROUND', background: { type: 'color', source: '#112233' } });
    await new Promise(resolve => setTimeout(resolve, 60));
    expect(receivedCalls).toHaveLength(1);

    // Mesmo fundo -> não deve disparar novamente
    fsm.dispatch({ type: 'SET_BACKGROUND', background: { type: 'color', source: '#112233' } });
    await new Promise(resolve => setTimeout(resolve, 60));
    expect(receivedCalls).toHaveLength(1);
  });

  it('processa webhook de entrada POST /api/automation/webhook/<id> com HTTP, toast e showWallpaper', async () => {
    const repo = new AutomationRepository(join(tempDir, 'auto-webhook.json'));
    repo.save({
      version: 1,
      enabled: true,
      obsConnection: { host: 'localhost', port: 4455, autoReconnect: true },
      lumikitConnection: { host: 'localhost', port: 5000 },
      nodes: [
        {
          id: 'trig-wh',
          kind: 'TRIGGER',
          label: 'Webhook Palco',
          position: { x: 0, y: 0 },
          triggerConfig: { type: 'ON_HTTP_WEBHOOK', webhookTriggerId: 'cena-louvor' },
        },
        {
          id: 'act-http',
          kind: 'ACTION_HTTP',
          label: 'POST Cena',
          position: { x: 200, y: -40 },
          actionHttpConfig: { url: `${baseUrl}/from-webhook`, method: 'POST', timeoutMs: 500 },
        },
        {
          id: 'act-notify',
          kind: 'NOTIFY_OPERATOR',
          label: 'Toast',
          position: { x: 200, y: 40 },
          actionNotifyConfig: { title: 'Cena aplicada', variant: 'success' },
        },
        {
          id: 'act-fsm',
          kind: 'ACTION_FSM',
          label: 'Papel de Parede',
          position: { x: 200, y: 120 },
          actionFsmConfig: { commandType: 'TOGGLE_OUTPUT_CONTROL', outputControlTarget: 'showWallpaper' },
        },
      ],
      edges: [
        { id: 'e-1', source: 'trig-wh', target: 'act-http', conditionOutcome: 'always' },
        { id: 'e-2', source: 'trig-wh', target: 'act-notify', conditionOutcome: 'always' },
        { id: 'e-3', source: 'trig-wh', target: 'act-fsm', conditionOutcome: 'always' },
      ],
    });

    const fsm = new FsmEngine();
    const notifications: ActionNotifyPayload[] = [];
    const runner = new DagRunner(
      repo,
      null,
      cmd => fsm.dispatch(cmd),
      payload => notifications.push(payload),
    );
    const context = { automationRepo: repo, dagRunner: runner, fsm } as unknown as ApiContext;

    const req = new Request('http://localhost:4040/api/automation/webhook/cena-louvor', { method: 'POST' });
    const res = await handleAutomationRoutes(req, new URL(req.url), context);
    expect(res?.status).toBe(200);
    expect(receivedCalls.map(call => call.pathname)).toEqual(['/from-webhook']);
    expect(notifications).toHaveLength(1);
    expect(notifications[0]?.title).toBe('Cena aplicada');
    expect(fsm.getState().outputControl.showWallpaper).toBe(true);
  });

  it('isola falha HTTP 500 e timeout real sem interromper ramos irmãos', async () => {
    const repo = new AutomationRepository(join(tempDir, 'auto-resilience.json'));
    repo.save({
      version: 1,
      enabled: true,
      obsConnection: { host: 'localhost', port: 4455, autoReconnect: true },
      lumikitConnection: { host: 'localhost', port: 5000 },
      nodes: [
        {
          id: 'trig',
          kind: 'TRIGGER',
          label: 'Teste',
          position: { x: 0, y: 0 },
          triggerConfig: { type: 'ON_ITEM_SELECT' },
        },
        {
          id: 'http-fail',
          kind: 'ACTION_HTTP',
          label: 'Falha 500',
          position: { x: 200, y: -60 },
          actionHttpConfig: { url: `${baseUrl}/fail`, method: 'POST', timeoutMs: 500 },
        },
        {
          id: 'http-timeout',
          kind: 'ACTION_HTTP',
          label: 'Timeout',
          position: { x: 200, y: 20 },
          actionHttpConfig: { url: `${baseUrl}/slow`, method: 'POST', timeoutMs: 60 },
        },
        {
          id: 'http-ok',
          kind: 'ACTION_HTTP',
          label: 'OK',
          position: { x: 200, y: 100 },
          actionHttpConfig: { url: `${baseUrl}/ok`, method: 'POST', timeoutMs: 500 },
        },
      ],
      edges: [
        { id: 'e-f', source: 'trig', target: 'http-fail', conditionOutcome: 'always' },
        { id: 'e-t', source: 'trig', target: 'http-timeout', conditionOutcome: 'always' },
        { id: 'e-o', source: 'trig', target: 'http-ok', conditionOutcome: 'always' },
      ],
    });

    const runner = new DagRunner(repo);
    const result = await runner.executeTrigger('ON_ITEM_SELECT', {
      triggerType: 'ON_ITEM_SELECT',
      state: buildSongState('#000000'),
    });

    expect(result.errors).toBe(2);
    expect(result.steps.find(step => step.nodeId === 'http-fail')?.status).toBe('error');
    expect(result.steps.find(step => step.nodeId === 'http-timeout')?.status).toBe('error');
    expect(result.steps.find(step => step.nodeId === 'http-ok')?.status).toBe('success');
  });
});
