/**
 * @module slices/pptx/daemon/__tests__/pptx-disk-scanner.test
 * @description Testes happy/edge para descoberta automática de `.pptx` e `.pdf` em disco.
 */

import { afterEach, describe, expect, it } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { PptxPresentation } from '../../contracts/pptx-contracts';
import { scanDiskForUntrackedDecks } from '../pptx-disk-scanner';
import type { PptxRepository } from '../pptx-repository';

const tempDirs: string[] = [];

function createTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'cordis-pptx-scan-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && existsSync(dir)) rmSync(dir, { recursive: true, force: true });
  }
});

describe('scanDiskForUntrackedDecks', () => {
  it('retorna lista vazia quando diretório não existe (edge)', () => {
    const fakeRepo = {
      getFilesDirectory: () => '/tmp/cordis-nonexistent-dir-xyz',
      listAll: () => [],
      savePresentation: (deck: PptxPresentation) => deck,
    } as unknown as PptxRepository;

    expect(scanDiskForUntrackedDecks(fakeRepo)).toEqual([]);
  });

  it('descobre novos .pdf em subpasta e ignora arquivos ocultos, não suportados e já registrados', () => {
    const rootDir = createTempDir();
    const subDir = join(rootDir, 'cultos');
    mkdirSync(subDir, { recursive: true });
    const knownPath = join(rootDir, 'ja-existe.pdf');
    const newPdfPath = join(subDir, 'novo.pdf');

    writeFileSync(knownPath, Buffer.from('%PDF-1.4'));
    writeFileSync(newPdfPath, Buffer.from('%PDF-1.4'));
    writeFileSync(join(rootDir, '.oculto.pdf'), Buffer.from('%PDF-1.4'));
    writeFileSync(join(rootDir, 'notas.txt'), 'ignored');

    const saved: Array<{ folder?: string; filePath?: string }> = [];
    const fakeRepo = {
      getFilesDirectory: () => rootDir,
      listAll: () => [{ filePath: knownPath }],
      savePresentation: (deck: { folder?: string; filePath?: string }) => {
        saved.push(deck);
        return deck as PptxPresentation;
      },
    } as unknown as PptxRepository;

    const created = scanDiskForUntrackedDecks(fakeRepo);
    expect(created.length).toBe(1);
    expect(saved[0]?.filePath).toBe(newPdfPath);
    expect(saved[0]?.folder).toBe('cultos');
  });
});
