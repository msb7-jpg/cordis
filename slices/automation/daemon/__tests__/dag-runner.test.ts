import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'bun:test';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import type { ScreenState, ActionCommand } from '@cordis/core';
import { INITIAL_SCREEN_STATE } from '@cordis/core';
import { DagRunner } from '../dag-runner';
import { AutomationRepository } from '../automation-repository';
import type { ActionNotifyPayload, AutomationGraph } from '../../contracts/automation-contracts';

describe('DagRunner (slices/automation/daemon)', () => {
  let tempDir = '';
  let testJsonPath = '';
  let repository: AutomationRepository;
  let mockHttpServer: ReturnType<typeof Bun.serve>;
  let mockHttpBaseUrl = '';
  let httpRequestsReceived: string[] = [];

  beforeAll(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'cordis-dag-'));
    testJsonPath = join(tempDir, 'dag-test.json');
    repository = new AutomationRepository(testJsonPath);
    mockHttpServer = Bun.serve({
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        httpRequestsReceived.push(url.pathname);
        if (url.pathname === '/api/fail-500') {
          return new Response(JSON.stringify({ ok: false, error: 'boom' }), { status: 500 });
        }
        return new Response(JSON.stringify({ ok: true }));
      },
    });
    mockHttpBaseUrl = `http://127.0.0.1:${mockHttpServer.port}`;
  });

  beforeEach(() => {
    httpRequestsReceived = [];
  });

  afterAll(() => {
    mockHttpServer?.stop(true);
    if (tempDir && existsSync(tempDir)) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('executa ramificação condicional com sucesso (True branch executado, False branch ignorado)', async () => {
    repository = new AutomationRepository(testJsonPath);

    const dispatchedCommands: ActionCommand[] = [];
    const mockDispatch = (command: ActionCommand) => {
      dispatchedCommands.push(command);
    };

    const testGraph: AutomationGraph = {
      version: 1,
      enabled: true,
      obsConnection: { host: 'localhost', port: 4455, autoReconnect: false },
      lumikitConnection: { host: 'localhost', port: 5000 },
      nodes: [
        {
          id: 'trig-1',
          kind: 'TRIGGER',
          label: 'Slide Alterado',
          position: { x: 0, y: 0 },
          triggerConfig: { type: 'ON_SLIDE_CHANGE' },
        },
        {
          id: 'cond-1',
          kind: 'CONDITION',
          label: 'É Bíblia?',
          position: { x: 100, y: 0 },
          conditionConfig: { field: 'mode', operator: 'equals', value: 'BIBLE' },
        },
        {
          id: 'act-true',
          kind: 'ACTION_FSM',
          label: 'Ação True (Next)',
          position: { x: 200, y: -50 },
          actionFsmConfig: { commandType: 'NAV_NEXT' },
        },
        {
          id: 'act-false',
          kind: 'ACTION_FSM',
          label: 'Ação False (Prev)',
          position: { x: 200, y: 50 },
          actionFsmConfig: { commandType: 'NAV_PREV' },
        },
      ],
      edges: [
        { id: 'e1', source: 'trig-1', target: 'cond-1', conditionOutcome: 'always' },
        { id: 'e2', source: 'cond-1', target: 'act-true', conditionOutcome: 'true' },
        { id: 'e3', source: 'cond-1', target: 'act-false', conditionOutcome: 'false' },
      ],
    };

    repository.save(testGraph);
    const runner = new DagRunner(repository, null, mockDispatch);

    // Contexto com mode: 'BIBLE'
    const bibleState: ScreenState = {
      ...INITIAL_SCREEN_STATE,
      mode: 'BIBLE',
    };

    await runner.executeTrigger('ON_SLIDE_CHANGE', {
      triggerType: 'ON_SLIDE_CHANGE',
      state: bibleState,
    });

    expect(dispatchedCommands.length).toBe(1);
    expect(dispatchedCommands[0]?.type).toBe('NAV_NEXT');
  });

  it('dispara requisição HTTP externa com sucesso e respeita timeout', async () => {
    httpRequestsReceived = [];

    const testGraph: AutomationGraph = {
      version: 1,
      enabled: true,
      obsConnection: { host: 'localhost', port: 4455, autoReconnect: false },
      lumikitConnection: { host: 'localhost', port: 5000 },
      nodes: [
        {
          id: 'trig-webhook',
          kind: 'TRIGGER',
          label: 'Trigger Webhook',
          position: { x: 0, y: 0 },
          triggerConfig: { type: 'ON_HTTP_WEBHOOK', webhookTriggerId: 'dmx-lights' },
        },
        {
          id: 'act-http',
          kind: 'ACTION_HTTP',
          label: 'Chama API de Luzes',
          position: { x: 100, y: 0 },
          actionHttpConfig: {
            url: `${mockHttpBaseUrl}/api/dmx/preset-1`,
            method: 'POST',
            timeoutMs: 800,
          },
        },
      ],
      edges: [{ id: 'e1', source: 'trig-webhook', target: 'act-http', conditionOutcome: 'always' }],
    };

    repository.save(testGraph);
    const runner = new DagRunner(repository, null, null);

    await runner.executeTrigger('ON_HTTP_WEBHOOK', {
      triggerType: 'ON_HTTP_WEBHOOK',
      state: INITIAL_SCREEN_STATE,
      webhookTriggerId: 'dmx-lights',
    });

    expect(httpRequestsReceived.length).toBe(1);
    expect(httpRequestsReceived[0]).toBe('/api/dmx/preset-1');
  });

  it('não trava o executor quando chamada HTTP externa expira ou falha (RNF-04)', async () => {
    const testGraph: AutomationGraph = {
      version: 1,
      enabled: true,
      obsConnection: { host: 'localhost', port: 4455, autoReconnect: false },
      lumikitConnection: { host: 'localhost', port: 5000 },
      nodes: [
        {
          id: 'trig-output-control',
          kind: 'TRIGGER',
          label: 'Trigger Output Control',
          position: { x: 0, y: 0 },
          triggerConfig: { type: 'ON_OUTPUT_CONTROL' },
        },
        {
          id: 'act-unreachable',
          kind: 'ACTION_HTTP',
          label: 'Servidor Inexistente',
          position: { x: 100, y: 0 },
          actionHttpConfig: {
            url: 'http://127.0.0.1:59999/unreachable',
            method: 'POST',
            timeoutMs: 100,
          },
        },
      ],
      edges: [{ id: 'e1', source: 'trig-output-control', target: 'act-unreachable', conditionOutcome: 'always' }],
    };

    repository.save(testGraph);
    const runner = new DagRunner(repository, null, null);

    // Deve resolver sem estourar exceção não tratada e registrar o erro no trace
    const result = await runner.executeTrigger('ON_OUTPUT_CONTROL', {
      triggerType: 'ON_OUTPUT_CONTROL',
      state: INITIAL_SCREEN_STATE,
    });
    expect(result.executed).toBe(2);
    expect(result.errors).toBe(1);
    expect(result.steps.length).toBe(2);
    expect(result.steps[1]?.status).toBe('error');
  });

  it('marca step como error e incrementa trace.errors quando ação HTTP recebe status 500', async () => {
    const testGraph: AutomationGraph = {
      version: 1,
      enabled: true,
      obsConnection: { host: 'localhost', port: 4455, autoReconnect: false },
      lumikitConnection: { host: 'localhost', port: 5000 },
      nodes: [
        {
          id: 'trig-500',
          kind: 'TRIGGER',
          label: 'Trigger 500',
          position: { x: 0, y: 0 },
          triggerConfig: { type: 'ON_SLIDE_CHANGE' },
        },
        {
          id: 'act-500',
          kind: 'ACTION_HTTP',
          label: 'Endpoint 500',
          position: { x: 100, y: 0 },
          actionHttpConfig: {
            url: `${mockHttpBaseUrl}/api/fail-500`,
            method: 'POST',
            timeoutMs: 800,
          },
        },
      ],
      edges: [{ id: 'e-500', source: 'trig-500', target: 'act-500', conditionOutcome: 'always' }],
    };

    repository.save(testGraph);
    const runner = new DagRunner(repository, null, null);
    const trace = await runner.executeTrigger('ON_SLIDE_CHANGE', {
      triggerType: 'ON_SLIDE_CHANGE',
      state: INITIAL_SCREEN_STATE,
    });
    expect(trace.errors).toBe(1);
    expect(trace.steps[1]?.status).toBe('error');
    expect(trace.steps[1]?.error).toContain('HTTP 500');
  });

  it('não quebra com regex inválida em nó CONDITION e não aciona ramo true', async () => {
    const testGraph: AutomationGraph = {
      version: 1,
      enabled: true,
      obsConnection: { host: 'localhost', port: 4455, autoReconnect: false },
      lumikitConnection: { host: 'localhost', port: 5000 },
      nodes: [
        {
          id: 'trig-bad-rx',
          kind: 'TRIGGER',
          label: 'Trigger',
          position: { x: 0, y: 0 },
          triggerConfig: { type: 'ON_SLIDE_CHANGE' },
        },
        {
          id: 'cond-bad-rx',
          kind: 'CONDITION',
          label: 'Regex Inválida',
          position: { x: 100, y: 0 },
          conditionConfig: { field: 'content', operator: 'regex', value: '[unclosed' },
        },
        {
          id: 'act-never',
          kind: 'ACTION_HTTP',
          label: 'Nunca Deve Rodar',
          position: { x: 200, y: 0 },
          actionHttpConfig: {
            url: `${mockHttpBaseUrl}/api/never-hit`,
            method: 'POST',
            timeoutMs: 500,
          },
        },
      ],
      edges: [
        { id: 'e1', source: 'trig-bad-rx', target: 'cond-bad-rx', conditionOutcome: 'always' },
        { id: 'e2', source: 'cond-bad-rx', target: 'act-never', conditionOutcome: 'true' },
      ],
    };

    repository.save(testGraph);
    const runner = new DagRunner(repository, null, null);
    const trace = await runner.executeTrigger('ON_SLIDE_CHANGE', {
      triggerType: 'ON_SLIDE_CHANGE',
      state: { ...INITIAL_SCREEN_STATE, foreground: { ...INITIAL_SCREEN_STATE.foreground, content: ['Teste'] } },
    });
    expect(trace.steps[1]?.conditionResult).toBe(false);
    expect(httpRequestsReceived).toEqual([]);
  });

  it('rejeita grafo cíclico ao salvar no AutomationRepository', () => {
    const cyclicGraph: AutomationGraph = {
      version: 1,
      enabled: true,
      obsConnection: { host: 'localhost', port: 4455, autoReconnect: false },
      lumikitConnection: { host: 'localhost', port: 5000 },
      nodes: [
        {
          id: 'a',
          kind: 'CONDITION',
          label: 'A',
          position: { x: 0, y: 0 },
          conditionConfig: { field: 'mode', operator: 'equals', value: 'SONG' },
        },
        {
          id: 'b',
          kind: 'CONDITION',
          label: 'B',
          position: { x: 100, y: 0 },
          conditionConfig: { field: 'mode', operator: 'equals', value: 'BIBLE' },
        },
      ],
      edges: [
        { id: 'e-ab', source: 'a', target: 'b', conditionOutcome: 'true' },
        { id: 'e-ba', source: 'b', target: 'a', conditionOutcome: 'true' },
      ],
    };
    expect(() => repository.save(cyclicGraph)).toThrow();
  });

  it('retorna steps estruturados com viaEdgeId e avalia outputControl específico', async () => {
    const dispatchedCommands: ActionCommand[] = [];
    const testGraph: AutomationGraph = {
      version: 1,
      enabled: true,
      obsConnection: { host: 'localhost', port: 4455, autoReconnect: false },
      lumikitConnection: { host: 'localhost', port: 5000 },
      nodes: [
        {
          id: 'trig-out',
          kind: 'TRIGGER',
          label: 'Saída',
          position: { x: 0, y: 0 },
          triggerConfig: { type: 'ON_OUTPUT_CONTROL' },
        },
        {
          id: 'cond-blackout',
          kind: 'CONDITION',
          label: 'Blackout Ativo?',
          position: { x: 100, y: 0 },
          conditionConfig: { field: 'outputControl', operator: 'equals', value: 'blackout' },
        },
        {
          id: 'act-bg',
          kind: 'ACTION_FSM',
          label: 'Trocar Fundo',
          position: { x: 200, y: 0 },
          actionFsmConfig: { commandType: 'SET_BACKGROUND', backgroundSource: '#10203A' },
        },
      ],
      edges: [
        { id: 'e-t-c', source: 'trig-out', target: 'cond-blackout', conditionOutcome: 'always' },
        { id: 'e-c-a', source: 'cond-blackout', target: 'act-bg', conditionOutcome: 'true' },
      ],
    };

    repository.save(testGraph);
    const runner = new DagRunner(repository, null, cmd => dispatchedCommands.push(cmd));
    const trace = await runner.executeTrigger('ON_OUTPUT_CONTROL', {
      triggerType: 'ON_OUTPUT_CONTROL',
      state: { ...INITIAL_SCREEN_STATE, outputControl: { ...INITIAL_SCREEN_STATE.outputControl, blackout: true } },
    });

    expect(trace.executed).toBe(3);
    expect(trace.errors).toBe(0);
    expect(trace.steps[1]?.viaEdgeId).toBe('e-t-c');
    expect(trace.steps[1]?.conditionResult).toBe(true);
    expect(trace.steps[2]?.viaEdgeId).toBe('e-c-a');
    expect(dispatchedCommands[0]?.type).toBe('SET_BACKGROUND');
  });

  it('avalia corretamente o operador condicional regex em nós CONDITION', async () => {
    const testGraph: AutomationGraph = {
      version: 1,
      enabled: true,
      obsConnection: { host: 'localhost', port: 4455, autoReconnect: false },
      lumikitConnection: { host: 'localhost', port: 5000 },
      nodes: [
        {
          id: 'trig-slide',
          kind: 'TRIGGER',
          label: 'Slide Changed',
          position: { x: 0, y: 0 },
          triggerConfig: { type: 'ON_SLIDE_CHANGE' },
        },
        {
          id: 'cond-regex',
          kind: 'CONDITION',
          label: 'Regex Aleluia',
          position: { x: 100, y: 0 },
          conditionConfig: {
            field: 'content',
            operator: 'regex',
            value: 'aleluia\\s+\\d+',
          },
        },
        {
          id: 'act-match',
          kind: 'ACTION_HTTP',
          label: 'Webhook Match',
          position: { x: 200, y: 0 },
          actionHttpConfig: {
            url: `${mockHttpBaseUrl}/api/regex-matched`,
            method: 'POST',
            timeoutMs: 1000,
          },
        },
      ],
      edges: [
        { id: 'e-trig-cond', source: 'trig-slide', target: 'cond-regex', conditionOutcome: 'always' },
        { id: 'e-cond-act', source: 'cond-regex', target: 'act-match', conditionOutcome: 'true' },
      ],
    };

    repository.save(testGraph);
    const runner = new DagRunner(repository, null, null);

    await runner.executeTrigger('ON_SLIDE_CHANGE', {
      triggerType: 'ON_SLIDE_CHANGE',
      state: {
        ...INITIAL_SCREEN_STATE,
        mode: 'SONG',
        foreground: {
          ...INITIAL_SCREEN_STATE.foreground,
          content: ['Cantai Aleluia 123 ao Senhor'],
        },
      },
    });

    expect(httpRequestsReceived).toContain('/api/regex-matched');
  });

  it('emite notificação NOTIFY_OPERATOR apenas no ramo condicional atendido e registra trace', async () => {
    const emittedToasts: ActionNotifyPayload[] = [];
    const testGraph: AutomationGraph = {
      version: 1,
      enabled: true,
      obsConnection: { host: 'localhost', port: 4455, autoReconnect: false },
      lumikitConnection: { host: 'localhost', port: 5000 },
      nodes: [
        {
          id: 'trig-notify',
          kind: 'TRIGGER',
          label: 'Troca de Slide',
          position: { x: 0, y: 0 },
          triggerConfig: { type: 'ON_SLIDE_CHANGE' },
        },
        {
          id: 'cond-chorus',
          kind: 'CONDITION',
          label: 'Contém Aleluia?',
          position: { x: 100, y: 0 },
          conditionConfig: { field: 'content', operator: 'contains', value: 'Aleluia' },
        },
        {
          id: 'act-notify-true',
          kind: 'NOTIFY_OPERATOR',
          label: 'Aviso Refrão',
          position: { x: 200, y: -40 },
          actionNotifyConfig: {
            title: 'Refrão em andamento',
            description: 'Trocar câmera para plano aberto',
            variant: 'warning',
          },
        },
        {
          id: 'act-notify-false',
          kind: 'NOTIFY_OPERATOR',
          label: 'Aviso Falso',
          position: { x: 200, y: 40 },
          actionNotifyConfig: {
            title: 'Não deve disparar',
            variant: 'info',
          },
        },
      ],
      edges: [
        { id: 'e-t-c', source: 'trig-notify', target: 'cond-chorus', conditionOutcome: 'always' },
        { id: 'e-c-true', source: 'cond-chorus', target: 'act-notify-true', conditionOutcome: 'true' },
        { id: 'e-c-false', source: 'cond-chorus', target: 'act-notify-false', conditionOutcome: 'false' },
      ],
    };

    repository.save(testGraph);
    const runner = new DagRunner(repository, null, null, payload => emittedToasts.push(payload));
    const trace = await runner.executeTrigger('ON_SLIDE_CHANGE', {
      triggerType: 'ON_SLIDE_CHANGE',
      state: {
        ...INITIAL_SCREEN_STATE,
        mode: 'SONG',
        foreground: {
          ...INITIAL_SCREEN_STATE.foreground,
          content: ['Aleluia ao Rei'],
        },
      },
    });

    expect(emittedToasts).toEqual([
      {
        title: 'Refrão em andamento',
        description: 'Trocar câmera para plano aberto',
        variant: 'warning',
      },
    ]);
    const notifyStep = trace.steps.find(step => step.nodeId === 'act-notify-true');
    expect(notifyStep?.status).toBe('success');
    expect(notifyStep?.output?.notified).toBe(true);
    expect(notifyStep?.summary).toContain('Refrão em andamento');
  });
});
