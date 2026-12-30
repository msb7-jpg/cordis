/**
 * @module apps/daemon/src/__tests__/runtime-state.test
 * @description Testes happy/sad/edge para descoberta de porta via `runtime.json`.
 */

import { afterEach, describe, expect, it } from 'bun:test';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bindRuntimeState, readRuntimeBaseUrl } from '../runtime-state';

const tempDirs: string[] = [];

function createTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'cordis-runtime-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  delete process.env.CORDIS_FALLBACK_FROM_PORT;
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && existsSync(dir)) rmSync(dir, { recursive: true, force: true });
  }
});

describe('runtime-state', () => {
  it('usa fallback localhost:4040 quando runtime.json não existe', () => {
    expect(readRuntimeBaseUrl(createTempDir())).toBe('http://localhost:4040');
  });

  it('usa fallback quando runtime.json está corrompido ou com porta inválida', () => {
    const dir = createTempDir();
    writeFileSync(join(dir, 'runtime.json'), '{bad-json', 'utf-8');
    expect(readRuntimeBaseUrl(dir)).toBe('http://localhost:4040');

    writeFileSync(join(dir, 'runtime.json'), JSON.stringify({ port: -1 }), 'utf-8');
    expect(readRuntimeBaseUrl(dir)).toBe('http://localhost:4040');
  });

  it('grava runtime.json atomicamente e lê porta alternativa', () => {
    const dir = createTempDir();
    process.env.CORDIS_FALLBACK_FROM_PORT = '4040';
    bindRuntimeState(dir, 4047);

    const parsed = JSON.parse(readFileSync(join(dir, 'runtime.json'), 'utf-8')) as {
      port: number;
      fallbackFromPort?: number;
    };
    expect(parsed.port).toBe(4047);
    expect(parsed.fallbackFromPort).toBe(4040);
    expect(readRuntimeBaseUrl(dir)).toBe('http://127.0.0.1:4047');
  });
});
