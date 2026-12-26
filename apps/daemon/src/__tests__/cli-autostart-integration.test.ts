import { afterEach, describe, expect, it } from 'bun:test';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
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
import { CliConfigRepository, DisplayRepository, SettingsRepository } from '@slices/navigation';
import { RemoteAuthManager } from '@slices/remote';
import { SongRepository, VagalumeClient } from '@slices/songs';
import { StageEngine } from '@slices/stage';
import { createApiRouter } from '../api/router';
import { DbClient } from '../db/db-client';
import type { WebSocketData } from '../ws/ws-handler';
import { createWebSocketHandler } from '../ws/ws-handler';

const CLI_PATH = resolve(import.meta.dir, '../cli.ts');

interface BootedDaemon {
  baseUrl: string;
  wsUrl: string;
  remoteAuth: RemoteAuthManager;
  fsm: FsmEngine;
  close: () => void;
}

function bootDaemonWithConfigs(
  cliConfig: { enabled: boolean; autoStart: boolean },
  remoteConfig: { enabled: boolean; autoStart: boolean; selectedHost: string },
  tempDirs: string[],
): BootedDaemon {
  const tempDir = mkdtempSync(join(tmpdir(), 'cordis-autostart-'));
  tempDirs.push(tempDir);
  writeFileSync(join(tempDir, 'settings.json'), JSON.stringify({ cli: cliConfig }), 'utf-8');
  writeFileSync(join(tempDir, 'remote-config.json'), JSON.stringify(remoteConfig), 'utf-8');

  const fsm = new FsmEngine();
  const dbClient = new DbClient(join(tempDir, 'cordis.sqlite'));
  const songRepo = new SongRepository(dbClient.getDb());
  const bibleRepo = new BibleRepository(dbClient.getDb());
  const liturgyRepo = new LiturgyRepository(join(tempDir, 'culto.json'));
  const automationRepo = new AutomationRepository(join(tempDir, 'automation.json'));
  const keymapRepo = new KeymapRepository(join(tempDir, 'keymap.json'));
  const mediaRepo = new MediaRepository(join(tempDir, 'media.json'), join(tempDir, 'media'));
  const settingsRepo = new SettingsRepository(join(tempDir, 'settings.json'));
  const displayRepo = new DisplayRepository(join(tempDir, 'display.json'), settingsRepo);
  const cliConfigRepo = new CliConfigRepository(join(tempDir, 'cli-config.json'), settingsRepo);
  const remoteAuth = new RemoteAuthManager(0, 3000, join(tempDir, 'remote-config.json'));
  const stageEngine = new StageEngine();
  const wsHandler = createWebSocketHandler({
    fsm,
    stageEngine,
    displayRepo,
    operatorSessionNonce: 'autostart-nonce',
    logger: createLogger('autostart-test'),
  });
  const router = createApiRouter({
    fsm,
    songRepo,
    vagalumeClient: new VagalumeClient(),
    bibleRepo,
    liturgyRepo,
    automationRepo,
    dagRunner: new DagRunner(automationRepo, null, command => fsm.dispatch(command)),
    keymapRepo,
    mediaRepo,
    displayRepo,
    cliConfigRepo,
    operatorSessionNonce: 'autostart-nonce',
    getClientCounts: () => wsHandler.getClientCounts(),
    stageEngine,
    remoteAuth,
  });

  const server: Server<WebSocketData> = Bun.serve<WebSocketData>({
    hostname: '127.0.0.1',
    port: 0,
    fetch: (request, serverInstance) => router.handle(request, serverInstance),
    websocket: wsHandler.websocket,
  });
  wsHandler.bindFsm(server);

  return {
    baseUrl: `http://127.0.0.1:${server.port}`,
    wsUrl: `ws://127.0.0.1:${server.port}/ws?type=operator`,
    remoteAuth,
    fsm,
    close() {
      stageEngine.clearAllAlerts();
      server.stop(true);
      dbClient.getDb().close();
    },
  };
}

async function runCli(baseUrl: string, args: string[]): Promise<{ stdout: string; stderr: string; code: number }> {
  const proc = Bun.spawn(['bun', CLI_PATH, ...args, '--url', baseUrl], { stdout: 'pipe', stderr: 'pipe' });
  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { stdout, stderr, code };
}

async function connectOperator(wsUrl: string, baseUrl: string): Promise<WebSocket> {
  const socket = new WebSocket(wsUrl);
  await new Promise<void>((resolveOpen, rejectOpen) => {
    const timer = setTimeout(() => rejectOpen(new Error('Timeout abrindo WS operator')), 5000);
    socket.addEventListener('open', () => {
      clearTimeout(timer);
      resolveOpen();
    });
    socket.addEventListener('error', () => {
      clearTimeout(timer);
      rejectOpen(new Error('Erro abrindo WS operator'));
    });
  });
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    const status = (await (await fetch(`${baseUrl}/api/status`)).json()) as { clientCounts: { operator: number } };
    if (status.clientCounts.operator >= 1) return socket;
    await Bun.sleep(20);
  }
  socket.close();
  throw new Error('Timeout aguardando registro do operador');
}

describe('CLI & Remote autoStart boot lifecycle', () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
    }
  });

  it('inicia CLI e Controle Remoto desligados quando autoStart=false (mesmo com enabled=true salvo)', async () => {
    const daemon = bootDaemonWithConfigs(
      { enabled: true, autoStart: false },
      { enabled: true, autoStart: false, selectedHost: 'auto' },
      tempDirs,
    );
    const operator = await connectOperator(daemon.wsUrl, daemon.baseUrl);
    try {
      const status = (await (await fetch(`${daemon.baseUrl}/api/status`)).json()) as { cli: { enabled: boolean } };
      expect(status.cli.enabled).toBe(false);

      const cliRes = await runCli(daemon.baseUrl, ['blackout', '--json']);
      expect(cliRes.code).toBe(1);
      expect(JSON.parse(cliRes.stderr).code).toBe('CLI_DISABLED');

      const tokens = daemon.remoteAuth.getPairingInfo();
      const verifyRes = await fetch(`${daemon.baseUrl}/api/remote/verify?token=${tokens.operatorToken}`);
      expect(verifyRes.status).toBe(403);
      const dispatchRes = await fetch(`${daemon.baseUrl}/api/remote/dispatch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: tokens.operatorToken,
          command: { type: 'TOGGLE_OUTPUT_CONTROL', target: 'blackout' },
        }),
      });
      expect(dispatchRes.status).toBe(403);
      expect(daemon.fsm.getState().outputControl.blackout).toBe(false);
    } finally {
      operator.close();
      daemon.close();
    }
  });

  it('inicia CLI e Controle Remoto ligados quando autoStart=true e bloqueia imediatamente ao desligar ao vivo', async () => {
    const daemon = bootDaemonWithConfigs(
      { enabled: false, autoStart: true },
      { enabled: false, autoStart: true, selectedHost: 'auto' },
      tempDirs,
    );
    const operator = await connectOperator(daemon.wsUrl, daemon.baseUrl);
    try {
      const status = (await (await fetch(`${daemon.baseUrl}/api/status`)).json()) as { cli: { enabled: boolean } };
      expect(status.cli.enabled).toBe(true);

      const cliOn = await runCli(daemon.baseUrl, ['blackout', '--json']);
      expect(cliOn.code).toBe(0);
      expect(daemon.fsm.getState().outputControl.blackout).toBe(true);

      const tokens = daemon.remoteAuth.getPairingInfo();
      const remoteOn = await fetch(`${daemon.baseUrl}/api/remote/dispatch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: tokens.operatorToken,
          command: { type: 'TOGGLE_OUTPUT_CONTROL', target: 'blackout' },
        }),
      });
      expect(remoteOn.status).toBe(200);
      expect(daemon.fsm.getState().outputControl.blackout).toBe(false);

      // Desliga ambos ao vivo via API e confirma bloqueio imediato
      const disableCli = await fetch(`${daemon.baseUrl}/api/cli/config`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: false }),
      });
      expect(disableCli.status).toBe(200);

      const disableRemote = await fetch(`${daemon.baseUrl}/api/remote/config`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: false }),
      });
      expect(disableRemote.status).toBe(200);

      const cliOff = await runCli(daemon.baseUrl, ['blackout', '--json']);
      expect(cliOff.code).toBe(1);
      expect(JSON.parse(cliOff.stderr).code).toBe('CLI_DISABLED');

      const remoteOff = await fetch(`${daemon.baseUrl}/api/remote/verify?token=${tokens.operatorToken}`);
      expect(remoteOff.status).toBe(403);
    } finally {
      operator.close();
      daemon.close();
    }
  });
});
