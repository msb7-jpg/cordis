/**
 * @module apps/daemon/src/__tests__/diagnostics-and-logs.test
 * @description Testes happy/sad/edge para `file-log-writer` e rotas loopback `/api/diagnostics/*`.
 */

import { afterEach, describe, expect, it } from 'bun:test';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ApiContext } from '../api/context';
import { handleDiagnosticsRoutes } from '../api/routes/diagnostics-router';
import { readJsonlLogs, resolveLogFilePath, writeJsonlLog } from '../file-log-writer';

const tempDirs: string[] = [];

function createTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'cordis-logs-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  delete process.env.CORDIS_DATA_DIR;
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && existsSync(dir)) rmSync(dir, { recursive: true, force: true });
  }
});

describe('file-log-writer', () => {
  it('retorna lista vazia quando arquivo não existe', () => {
    const dir = createTempDir();
    expect(readJsonlLogs({ baseDataDir: dir })).toEqual([]);
  });

  it('grava entradas estruturadas, filtra por source/level e ignora linhas corrompidas', () => {
    const dir = createTempDir();
    writeJsonlLog({ level: 'info', source: 'daemon', module: 'boot', msg: 'ready' }, dir);
    writeJsonlLog({ level: 'error', source: 'ui', module: 'updater', msg: 'failed' }, dir);
    writeJsonlLog({ level: 'warn', source: 'desktop', module: 'monitors', msg: 'single display' }, dir);
    const logFile = resolveLogFilePath(dir);
    mkdirSync(join(dir, 'logs'), { recursive: true });
    appendFileSync(logFile, '{not-json\n\n', 'utf-8');

    expect(readJsonlLogs({ baseDataDir: dir }).length).toBe(3);
    expect(readJsonlLogs({ baseDataDir: dir, source: 'ui' }).length).toBe(1);
    expect(readJsonlLogs({ baseDataDir: dir, level: 'warn' })[0]?.module).toBe('monitors');
    expect(readJsonlLogs({ baseDataDir: dir, tail: 1 })[0]?.source).toBe('desktop');
  });
});

describe('handleDiagnosticsRoutes', () => {
  it('retorna null para rotas fora de /api/diagnostics', async () => {
    const req = new Request('http://127.0.0.1/api/status');
    expect(await handleDiagnosticsRoutes(req, new URL(req.url), {} as ApiContext)).toBeNull();
  });

  it('retorna 400 para payload de log inválido', async () => {
    process.env.CORDIS_DATA_DIR = createTempDir();
    const req = new Request('http://127.0.0.1/api/diagnostics/client-log', {
      method: 'POST',
      body: JSON.stringify({ module: '', message: '' }),
    });
    const res = await handleDiagnosticsRoutes(req, new URL(req.url), {} as ApiContext);
    expect(res?.status).toBe(400);
  });

  it('grava client-log via POST e consulta via GET com filtros', async () => {
    const dir = createTempDir();
    process.env.CORDIS_DATA_DIR = dir;
    const postReq = new Request('http://127.0.0.1/api/diagnostics/client-log', {
      method: 'POST',
      body: JSON.stringify({ level: 'error', module: 'ws', message: 'disconnected' }),
    });
    const postRes = await handleDiagnosticsRoutes(postReq, new URL(postReq.url), {} as ApiContext);
    expect(postRes?.status).toBe(200);

    const getReq = new Request('http://127.0.0.1/api/diagnostics/logs?source=ui&level=error&tail=5');
    const getRes = await handleDiagnosticsRoutes(getReq, new URL(getReq.url), {} as ApiContext);
    expect(getRes?.status).toBe(200);
    const body = (await getRes?.json()) as { ok: boolean; data: Array<{ msg: string }> };
    expect(body.ok).toBe(true);
    expect(body.data[0]?.msg).toBe('disconnected');
  });
});
