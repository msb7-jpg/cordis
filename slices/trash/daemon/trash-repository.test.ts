/**
 * @module slices/trash/daemon/trash-repository.test
 * @description Testes unitários para o repositório da Lixeira recuperável (`TrashRepository`).
 */

import { afterEach, describe, expect, it } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { TrashRepository } from './trash-repository';

const tempDirs: string[] = [];

function createTempDataDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'cordis-trash-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && existsSync(dir)) rmSync(dir, { recursive: true, force: true });
  }
});

describe('TrashRepository', () => {
  it('records, lists, and restores a deleted media file', () => {
    const dataDir = createTempDataDir();
    const mediaDir = join(dataDir, 'assets', 'media', 'images');
    mkdirSync(mediaDir, { recursive: true });
    const filePath = join(mediaDir, 'fundo.png');
    writeFileSync(filePath, 'conteudo-original', 'utf-8');

    const repo = new TrashRepository(dataDir);
    const recorded = repo.recordDeletedMedia(filePath, { name: 'fundo.png' });
    rmSync(filePath);

    expect(existsSync(filePath)).toBe(false);
    expect(repo.list()).toHaveLength(1);
    expect(repo.list()[0]?.id).toBe(recorded.id);

    const restored = repo.restore(recorded.id);
    expect(restored?.id).toBe(recorded.id);
    expect(existsSync(filePath)).toBe(true);
    expect(readFileSync(filePath, 'utf-8')).toBe('conteudo-original');
    expect(repo.list()).toHaveLength(0);
  });

  it('removes a single item permanently and empties remaining items', () => {
    const dataDir = createTempDataDir();
    const mediaDir = join(dataDir, 'assets', 'media');
    mkdirSync(mediaDir, { recursive: true });
    const firstFile = join(mediaDir, 'first.mp4');
    const secondFile = join(mediaDir, 'second.mp4');
    writeFileSync(firstFile, 'one', 'utf-8');
    writeFileSync(secondFile, 'two', 'utf-8');

    const repo = new TrashRepository(dataDir);
    const firstEntry = repo.recordDeletedMedia(firstFile, { name: 'first.mp4' });
    repo.recordDeletedMedia(secondFile, { name: 'second.mp4' });

    expect(repo.removePermanently(firstEntry.id)).toBe(true);
    expect(repo.removePermanently('missing-id')).toBe(false);
    expect(repo.list()).toHaveLength(1);

    const removedCount = repo.empty();
    expect(removedCount).toBe(1);
    expect(repo.list()).toHaveLength(0);
  });

  it('rejects paths outside the allowed data directory', () => {
    const dataDir = createTempDataDir();
    const outsideDir = createTempDataDir();
    const outsideFile = join(outsideDir, 'secret.txt');
    writeFileSync(outsideFile, 'nope', 'utf-8');

    const repo = new TrashRepository(dataDir);
    expect(() => repo.recordDeletedMedia(outsideFile, { name: 'secret.txt' })).toThrow();
  });
});
