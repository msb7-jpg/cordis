import { describe, it, expect, beforeAll, afterAll } from 'bun:test';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { KeymapRepository } from '../keymap-repository';
import { DEFAULT_KEYMAP_CONFIG } from '../../contracts/keymap-contracts';

describe('KeymapRepository (slices/keymap/daemon)', () => {
  let tempDir = '';
  let testJsonPath = '';

  beforeAll(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'cordis-keymap-'));
    testJsonPath = join(tempDir, 'keybindings.json');
  });

  afterAll(() => {
    if (tempDir && existsSync(tempDir)) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('cria automaticamente o arquivo keybindings.json padrão se inexistente', () => {
    const repo = new KeymapRepository(testJsonPath);
    const config = repo.load();

    expect(config.bindings.length).toBe(DEFAULT_KEYMAP_CONFIG.bindings.length);
    expect(existsSync(testJsonPath)).toBe(true);
  });

  it('salva alterações de atalhos e as recupera com persistência atômica', () => {
    const repo = new KeymapRepository(testJsonPath);
    const current = repo.load();

    const updated = {
      ...current,
      bindings: [
        ...current.bindings,
        {
          id: 'custom-blackout-b',
          action: 'OUTPUT_BLACKOUT' as const,
          combo: 'b',
          scope: 'global' as const,
          description: 'Custom Blackout B key',
        },
      ],
    };

    repo.save(updated);
    const loaded = repo.load();
    expect(loaded.bindings.some(b => b.id === 'custom-blackout-b')).toBe(true);
  });

  it('restaura configurações de fábrica com resetToDefaults', () => {
    const repo = new KeymapRepository(testJsonPath);
    const restored = repo.resetToDefaults();

    expect(restored.bindings.length).toBe(DEFAULT_KEYMAP_CONFIG.bindings.length);
    expect(restored.bindings.some(b => b.id === 'custom-blackout-b')).toBe(false);
  });
});
