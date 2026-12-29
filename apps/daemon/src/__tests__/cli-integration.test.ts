import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { Server } from 'bun';
import { FsmEngine } from '@cordis/core';
import { createLogger } from '@cordis/core/logger';
import { AutomationRepository, DagRunner } from '@slices/automation';
import { BibleRepository } from '@slices/bible';
import { KeymapRepository } from '@slices/keymap';
import { LiturgyRepository } from '@slices/liturgy/daemon/liturgy-repository';
import { MediaRepository } from '@slices/media';
import { CliConfigRepository, DisplayRepository } from '@slices/navigation';
import { RemoteAuthManager } from '@slices/remote';
import { SongRepository, VagalumeClient } from '@slices/songs';
import { StageEngine } from '@slices/stage';
import { createApiRouter } from '../api/router';
import { DbClient } from '../db/db-client';
import type { WebSocketData } from '../ws/ws-handler';
import { createWebSocketHandler } from '../ws/ws-handler';

const CLI_PATH = resolve(import.meta.dir, '../cli.ts');
const BIBLE_SEED_PATH = resolve(import.meta.dir, '../../../../slices/bible/pt_acrf.bib');

interface CliResult {
  stdout: string;
  stderr: string;
  code: number;
}

interface WsEnvelope {
  type: string;
  state?: {
    mode: string;
    foreground: { slideIndex: number; totalSlides: number };
    outputControl: { blackout: boolean };
  };
}

function runCli(baseUrl: string, args: string[]): Promise<CliResult> {
  return new Promise(resolveResult => {
    const proc = Bun.spawn(['bun', CLI_PATH, ...args, '--url', baseUrl], {
      stdout: 'pipe',
      stderr: 'pipe',
    });
    Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]).then(
      ([stdout, stderr, code]) => resolveResult({ stdout, stderr, code }),
    );
  });
}

function openWsClient(wsUrl: string): Promise<{
  socket: WebSocket;
  messages: WsEnvelope[];
  waitFor: (predicate: (msg: WsEnvelope) => boolean) => Promise<WsEnvelope>;
}> {
  return new Promise((resolveSocket, rejectSocket) => {
    const messages: WsEnvelope[] = [];
    const waiters: Array<{ predicate: (msg: WsEnvelope) => boolean; resolve: (msg: WsEnvelope) => void }> = [];
    const socket = new WebSocket(wsUrl);

    const timer = setTimeout(() => rejectSocket(new Error(`Timeout abrindo WS: ${wsUrl}`)), 5000);
    socket.addEventListener('message', event => {
      const parsed = JSON.parse(String(event.data)) as WsEnvelope;
      messages.push(parsed);
      for (let idx = waiters.length - 1; idx >= 0; idx -= 1) {
        const waiter = waiters[idx];
        if (waiter && waiter.predicate(parsed)) {
          waiters.splice(idx, 1);
          waiter.resolve(parsed);
        }
      }
    });
    socket.addEventListener('open', () => {
      clearTimeout(timer);
      resolveSocket({
        socket,
        messages,
        waitFor(predicate) {
          const existing = messages.find(predicate);
          if (existing) return Promise.resolve(existing);
          return new Promise((resolveMsg, rejectMsg) => {
            const waitTimer = setTimeout(() => rejectMsg(new Error('Timeout aguardando mensagem WS')), 5000);
            waiters.push({
              predicate,
              resolve(msg) {
                clearTimeout(waitTimer);
                resolveMsg(msg);
              },
            });
          });
        },
      });
    });
    socket.addEventListener('error', () => {
      clearTimeout(timer);
      rejectSocket(new Error(`Erro WS em ${wsUrl}`));
    });
  });
}

async function waitForClientCount(baseUrl: string, role: 'operator' | 'projector', expected: number): Promise<void> {
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    const res = await fetch(`${baseUrl}/api/status`);
    const body = (await res.json()) as { clientCounts: Record<string, number> };
    if (body.clientCounts[role] === expected) return;
    await Bun.sleep(20);
  }
  throw new Error(`Timeout aguardando clientCounts.${role} === ${expected}`);
}

describe('CLI ↔ Daemon Real Integration', () => {
  let tempDir = '';
  let server: Server<WebSocketData>;
  let baseUrl = '';
  let wsBaseUrl = '';
  let dbClient: DbClient;
  let fsm: FsmEngine;
  let cliConfigRepo: CliConfigRepository;
  let stageEngine: StageEngine;
  let mediaRepo: MediaRepository;

  beforeAll(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'cordis-cli-int-'));
    const mediaDir = join(tempDir, 'media');
    mkdirSync(join(mediaDir, 'images'), { recursive: true });
    writeFileSync(join(mediaDir, 'images', 'ceu azul.png'), 'png-stub');

    fsm = new FsmEngine();
    dbClient = new DbClient(join(tempDir, 'cordis.sqlite'));
    const songRepo = new SongRepository(dbClient.getDb());
    songRepo.upsertSong({
      id: 'song-int-1',
      title: 'Hino Integração',
      artist: 'Coral',
      sections: [
        { id: 's1', index: 1, lines: ['Primeira estrofe'] },
        { id: 's2', index: 2, lines: ['Segunda estrofe'] },
      ],
    });

    const bibleRepo = new BibleRepository(dbClient.getDb());
    bibleRepo.seedFromBibFile(BIBLE_SEED_PATH, 'ACF', 'Almeida Corrigida e Fiel');

    const liturgyRepo = new LiturgyRepository(join(tempDir, 'culto.json'));
    const automationRepo = new AutomationRepository(join(tempDir, 'automation.json'));
    const keymapRepo = new KeymapRepository(join(tempDir, 'keymap.json'));
    mediaRepo = new MediaRepository(join(tempDir, 'media.json'), mediaDir);
    mediaRepo.scanMediaDirectory(true);
    const displayRepo = new DisplayRepository(join(tempDir, 'display.json'));
    cliConfigRepo = new CliConfigRepository(join(tempDir, 'cli-config.json'));
    stageEngine = new StageEngine();
    const logger = createLogger('cli-int-test');
    const wsHandler = createWebSocketHandler({
      fsm,
      stageEngine,
      displayRepo,
      operatorSessionNonce: 'int-nonce',
      logger,
    });
    const dagRunner = new DagRunner(automationRepo, null, command => fsm.dispatch(command));
    const remoteAuth = new RemoteAuthManager(0, 3000, join(tempDir, 'remote.json'));
    const router = createApiRouter({
      fsm,
      songRepo,
      vagalumeClient: new VagalumeClient(),
      bibleRepo,
      liturgyRepo,
      automationRepo,
      dagRunner,
      keymapRepo,
      mediaRepo,
      displayRepo,
      cliConfigRepo,
      operatorSessionNonce: 'int-nonce',
      getClientCounts: () => wsHandler.getClientCounts(),
      stageEngine,
      remoteAuth,
    });

    server = Bun.serve<WebSocketData>({
      hostname: '127.0.0.1',
      port: 0,
      fetch: (request, serverInstance) => router.handle(request, serverInstance),
      websocket: wsHandler.websocket,
    });
    wsHandler.bindFsm(server);
    baseUrl = `http://127.0.0.1:${server.port}`;
    wsBaseUrl = `ws://127.0.0.1:${server.port}/ws`;
  });

  beforeEach(() => {
    cliConfigRepo.saveConfig({ enabled: false, autoStart: false });
    fsm.dispatch({ type: 'CLEAR_SCREEN' });
    fsm.dispatch({ type: 'CLEAR_OUTPUT_CONTROL' });
    stageEngine.clearAllAlerts();
  });

  afterAll(() => {
    stageEngine?.clearAllAlerts();
    server?.stop(true);
    dbClient?.getDb().close();
    if (tempDir && existsSync(tempDir)) rmSync(tempDir, { recursive: true, force: true });
  });

  it('retorna 404 JSON para rota /api/* inexistente (sem mascarar com 200)', async () => {
    const res = await fetch(`${baseUrl}/api/rota-fantasma`);
    expect(res.status).toBe(404);
    const body = (await res.json()) as { ok: boolean };
    expect(body.ok).toBe(false);
  });

  it('bloqueia mutação com CLI_DISABLED e OPERATOR_UI_CLOSED (mesmo com projetor conectado)', async () => {
    const disabled = await runCli(baseUrl, ['blackout', '--json']);
    expect(disabled.code).toBe(1);
    expect(JSON.parse(disabled.stderr).code).toBe('CLI_DISABLED');

    cliConfigRepo.saveConfig({ enabled: true, autoStart: false });
    const projector = await openWsClient(`${wsBaseUrl}?type=projector`);
    try {
      await waitForClientCount(baseUrl, 'projector', 1);
      const noOperator = await runCli(baseUrl, ['blackout', '--json']);
      expect(noOperator.code).toBe(1);
      expect(JSON.parse(noOperator.stderr).code).toBe('OPERATOR_UI_CLOSED');
    } finally {
      projector.socket.close();
      await waitForClientCount(baseUrl, 'projector', 0);
    }
  });

  it('sincroniza projeção, navegação e aviso NO_PROJECTOR_CONNECTED via WS real', async () => {
    cliConfigRepo.saveConfig({ enabled: true, autoStart: false });
    const operator = await openWsClient(`${wsBaseUrl}?type=operator`);
    try {
      await waitForClientCount(baseUrl, 'operator', 1);

      const playRes = await runCli(baseUrl, ['song', 'play', 'song-int-1', '0', '--json']);
      expect(playRes.code).toBe(0);
      expect(JSON.parse(playRes.stdout).warnings).toContain('NO_PROJECTOR_CONNECTED');
      await operator.waitFor(msg => msg.type === 'STATE_CHANGED' && msg.state?.mode === 'SONG');

      const projector = await openWsClient(`${wsBaseUrl}?type=projector`);
      try {
        await waitForClientCount(baseUrl, 'projector', 1);
        const nextRes = await runCli(baseUrl, ['next', '--json']);
        expect(nextRes.code).toBe(0);
        const nextJson = JSON.parse(nextRes.stdout) as {
          warnings?: string[];
          data: { foreground: { slideIndex: number } };
        };
        expect(nextJson.warnings).toBeUndefined();
        expect(nextJson.data.foreground.slideIndex).toBe(1);

        const clamped = await runCli(baseUrl, ['goto', '999999', '--json']);
        expect(clamped.code).toBe(0);
        expect(JSON.parse(clamped.stdout).data.foreground.slideIndex).toBe(1);

        await projector.waitFor(msg => msg.type === 'STATE_CHANGED' && msg.state?.foreground.slideIndex === 1);
      } finally {
        projector.socket.close();
        await waitForClientCount(baseUrl, 'projector', 0);
      }
    } finally {
      operator.socket.close();
      await waitForClientCount(baseUrl, 'operator', 0);
    }
  });

  it('consulta bíblia real e aciona alertas, timer, recado pastoral e mídia com espaço', async () => {
    cliConfigRepo.saveConfig({ enabled: true, autoStart: false });
    const operator = await openWsClient(`${wsBaseUrl}?type=operator`);
    try {
      await waitForClientCount(baseUrl, 'operator', 1);

      const bible = await runCli(baseUrl, ['bible', 'quick', 'jo 3 16', '--json']);
      expect(bible.code).toBe(0);
      const bibleJson = JSON.parse(bible.stdout) as { data: { reference: string; verses: Array<{ text: string }> } };
      expect(bibleJson.data.reference).toBe('João 3:16');
      expect(bibleJson.data.verses[0]?.text).toContain('Porque Deus amou o mundo');

      const alert = await runCli(baseUrl, ['stage', 'alert', 'Aviso de teste', '--json']);
      expect(alert.code).toBe(0);
      expect(stageEngine.getState().activeAlert?.message).toBe('Aviso de teste');

      const countdown = await runCli(baseUrl, ['stage', 'countdown', '120', '--json']);
      expect(countdown.code).toBe(0);
      expect(stageEngine.getState().timer.durationSeconds).toBe(120);
      expect(stageEngine.getState().timer.isRunning).toBe(true);

      const pastorMsg = await runCli(baseUrl, ['stage', 'message', 'Encerrar em 2 min', '--json']);
      expect(pastorMsg.code).toBe(0);
      expect(stageEngine.getState().pastorMessage?.message).toBe('Encerrar em 2 min');

      const mediaItem = mediaRepo.listMedia().find(item => item.name.includes('ceu azul'));
      expect(mediaItem).toBeDefined();
      const bgRes = await runCli(baseUrl, ['media', 'bg', mediaItem!.id, '--json']);
      expect(bgRes.code).toBe(0);
      expect(fsm.getState().background?.source).toBe(`/api/media/stream/${encodeURIComponent(mediaItem!.id)}`);

      const remoteText = await runCli(baseUrl, ['remote', 'info']);
      expect(remoteText.code).toBe(0);
      expect(remoteText.stdout).toContain('/remote/preacher?token=');
      expect(remoteText.stdout).toContain('/remote/operator?token=');
      expect(remoteText.stdout).toContain('/stage');
      expect(remoteText.stdout).not.toContain('undefined');

      const remoteJson = await runCli(baseUrl, ['remote', 'info', '--json']);
      expect(remoteJson.code).toBe(0);
      const parsedRemote = JSON.parse(remoteJson.stdout) as {
        ok: boolean;
        data: { preacherUrl: string; operatorUrl: string; stageUrl: string };
      };
      expect(parsedRemote.ok).toBe(true);
      expect(remoteText.stdout).toContain(parsedRemote.data.preacherUrl);
      expect(remoteText.stdout).toContain(parsedRemote.data.operatorUrl);
      expect(remoteText.stdout).toContain(parsedRemote.data.stageUrl);
    } finally {
      operator.socket.close();
      await waitForClientCount(baseUrl, 'operator', 0);
    }
  });

  it('rejeita argumentos inválidos e comandos/flags desconhecidos em JSON', async () => {
    const cases: Array<[string[], string]> = [
      [['goto', '-1', '--json'], 'INVALID_ARGUMENT'],
      [['goto', '2abc', '--json'], 'INVALID_ARGUMENT'],
      [['song', 'play', 'song-int-1', 'abc', '--json'], 'INVALID_ARGUMENT'],
      [['stage', 'countdown', '0', '--json'], 'INVALID_ARGUMENT'],
      [['stage', 'countdown', 'abc', '--json'], 'INVALID_ARGUMENT'],
      [['stage', 'countdown', '999999', '--json'], 'INVALID_ARGUMENT'],
      [['comando-inexistente', '--json'], 'UNKNOWN_COMMAND'],
      [['status', '--flag-invalida', '--json'], 'INVALID_ARGUMENT'],
    ];

    for (const [args, expectedCode] of cases) {
      const result = await runCli(baseUrl, args);
      expect(result.code).toBe(1);
      const parsed = JSON.parse(result.stderr) as { ok: boolean; code: string };
      expect(parsed.ok).toBe(false);
      expect(parsed.code).toBe(expectedCode);
    }
  });

  it('valida ForegroundLayerSchema em runtime no HTTP e no WebSocket para PRESENT_ITEM', async () => {
    cliConfigRepo.saveConfig({ enabled: true, autoStart: false });
    const operator = await openWsClient(`${wsBaseUrl}?type=operator`);
    try {
      await waitForClientCount(baseUrl, 'operator', 1);

      const badHttp = await fetch(`${baseUrl}/api/fsm/dispatch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command: { type: 'PRESENT_ITEM', itemId: 'bad', mode: 'SONG', foreground: { content: 'not-array' } },
        }),
      });
      expect(badHttp.status).toBe(400);
      expect(fsm.getState().mode).toBe('EMPTY');

      operator.socket.send(
        JSON.stringify({
          type: 'DISPATCH',
          command: { type: 'PRESENT_ITEM', itemId: 'bad-ws', mode: 'SONG', foreground: { content: 'not-array' } },
        }),
      );
      await Bun.sleep(50);
      expect(fsm.getState().mode).toBe('EMPTY');
    } finally {
      operator.socket.close();
      await waitForClientCount(baseUrl, 'operator', 0);
    }
  });
});
