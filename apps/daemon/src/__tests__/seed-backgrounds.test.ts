/**
 * @module cordis/daemon/tests/seed-backgrounds
 * @description Testes unitários para sincronização idempotente de fundos padrão empacotados no boot do daemon.
 */

import { afterEach, describe, expect, it } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createLogger } from '@cordis/core/logger';
import { seedDefaultBackgrounds } from '../seed-backgrounds';

const tempDirs: string[] = [];

function createTempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

describe('seedDefaultBackgrounds', () => {
  const logger = createLogger('seed-backgrounds-test');

  it('copia fundos padrão de worship e bible em instalação limpa', () => {
    const seedRoot = createTempDir('cordis-seed-src-');
    const targetMedia = createTempDir('cordis-seed-dst-');

    mkdirSync(join(seedRoot, 'worship'), { recursive: true });
    mkdirSync(join(seedRoot, 'bible'), { recursive: true });
    writeFileSync(join(seedRoot, 'worship', 'aurora-emerald.webm'), 'webm-bytes');
    writeFileSync(join(seedRoot, 'worship', 'aurora-emerald.jpg'), 'jpg-bytes');
    writeFileSync(join(seedRoot, 'bible', 'sanctuary.svg'), '<svg/>');

    const copied = seedDefaultBackgrounds(seedRoot, targetMedia, logger);

    expect(copied).toBe(3);
    expect(existsSync(join(targetMedia, 'backgrounds', 'worship', 'aurora-emerald.webm'))).toBe(true);
    expect(existsSync(join(targetMedia, 'backgrounds', 'worship', 'aurora-emerald.jpg'))).toBe(true);
    expect(existsSync(join(targetMedia, 'backgrounds', 'bible', 'sanctuary.svg'))).toBe(true);
  });

  it('sincroniza apenas novos arquivos em instalações existentes sem sobrescrever os do usuário', () => {
    const seedRoot = createTempDir('cordis-seed-src-');
    const targetMedia = createTempDir('cordis-seed-dst-');

    mkdirSync(join(seedRoot, 'worship'), { recursive: true });
    mkdirSync(join(targetMedia, 'backgrounds', 'worship'), { recursive: true });

    writeFileSync(join(seedRoot, 'worship', 'existing.jpg'), 'seed-version');
    writeFileSync(join(seedRoot, 'worship', 'aurora-emerald.webm'), 'new-webm');
    writeFileSync(join(targetMedia, 'backgrounds', 'worship', 'existing.jpg'), 'user-version');

    const firstPass = seedDefaultBackgrounds(seedRoot, targetMedia, logger);
    expect(firstPass).toBe(1);
    expect(readFileSync(join(targetMedia, 'backgrounds', 'worship', 'existing.jpg'), 'utf-8')).toBe('user-version');
    expect(readFileSync(join(targetMedia, 'backgrounds', 'worship', 'aurora-emerald.webm'), 'utf-8')).toBe('new-webm');

    const secondPass = seedDefaultBackgrounds(seedRoot, targetMedia, logger);
    expect(secondPass).toBe(0);
  });
});
