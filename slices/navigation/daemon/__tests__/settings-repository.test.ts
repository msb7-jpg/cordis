/**
 * @module slices/navigation/daemon/__tests__/settings-repository.test
 * @description Testes de persistência atômica e validação Zod v4 de `settings.json`.
 */

import { describe, expect, it } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';
import {
  buildCordisSettingsJsonSchema,
  DEFAULT_TOPBAR_SLOTS,
  MAX_TOPBAR_SLOTS,
} from '../../contracts/settings-contracts';
import { handleSettingsRoutes } from '../routes/settings-router';
import { SettingsRepository } from '../settings-repository';

describe('SettingsRepository (settings.json)', () => {
  it('retorna defaults quando settings.json não existe', () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'cordis-settings-'));
    try {
      const repo = new SettingsRepository(join(tempDir, 'settings.json'));
      const settings = repo.getSettings();
      expect(settings.version).toBe(1);
      expect(settings.topbar.slots).toEqual(DEFAULT_TOPBAR_SLOTS);
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('persiste e recarrega slots atualizados via updateSettings', () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'cordis-settings-'));
    const filePath = join(tempDir, 'settings.json');
    try {
      const repo = new SettingsRepository(filePath);
      const updated = repo.updateSettings({ topbar: { slots: ['bible', 'timer', 'trash'] } });
      expect(updated.topbar.slots).toEqual(['bible', 'timer', 'trash']);

      const raw = JSON.parse(readFileSync(filePath, 'utf-8')) as { topbar: { slots: string[] } };
      expect(raw.topbar.slots).toEqual(['bible', 'timer', 'trash']);

      const reloaded = new SettingsRepository(filePath).getSettings();
      expect(reloaded.topbar.slots).toEqual(['bible', 'timer', 'trash']);
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('rejeita slots duplicados ou acima do limite e faz fallback em JSON corrompido', () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'cordis-settings-'));
    const filePath = join(tempDir, 'settings.json');
    try {
      const repo = new SettingsRepository(filePath);
      expect(() => repo.updateSettings({ topbar: { slots: ['bible', 'bible'] } })).toThrow();
      expect(() =>
        repo.updateSettings({ topbar: { slots: ['bible', 'automations', 'stage', 'timer', 'alerts', 'theme'] } }),
      ).toThrow();

      writeFileSync(filePath, '{corrupted json', 'utf-8');
      const fallback = new SettingsRepository(filePath).getSettings();
      expect(fallback.topbar.slots).toEqual(DEFAULT_TOPBAR_SLOTS);
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('gera JSON Schema válido de settings.json com uniqueItems e enum de slots', () => {
    const schema = buildCordisSettingsJsonSchema() as {
      properties: {
        version: { const: number };
        topbar: { properties: { slots: { maxItems: number; uniqueItems: boolean; items: { enum: string[] } } } };
      };
    };

    expect(schema.properties.version.const).toBe(1);
    expect(schema.properties.topbar.properties.slots.maxItems).toBe(MAX_TOPBAR_SLOTS);
    expect(schema.properties.topbar.properties.slots.uniqueItems).toBe(true);
    expect(schema.properties.topbar.properties.slots.items.enum).toContain('bible');
    expect(schema.properties.topbar.properties.slots.items.enum).toContain('settings');
  });

  it('expõe GET /api/settings/schema pelo router de configurações', async () => {
    const req = new Request('http://127.0.0.1:4040/api/settings/schema', { method: 'GET' });
    const res = await handleSettingsRoutes(req, new URL(req.url), {} as ApiContext);
    expect(res).not.toBeNull();
    expect(res?.status).toBe(200);
    const body = (await res?.json()) as { ok: boolean; data: { properties: { topbar: unknown; version: unknown } } };
    expect(body.ok).toBe(true);
    expect(body.data.properties.version).toBeDefined();
    expect(body.data.properties.topbar).toBeDefined();
  });
});
