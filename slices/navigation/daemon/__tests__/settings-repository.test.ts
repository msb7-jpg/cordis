/**
 * @module slices/navigation/daemon/__tests__/settings-repository.test
 * @description Testes de persistência JSONC atômica, preservação de comentários e migração legada de `settings.json`.
 */

import { describe, expect, it } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';
import { DEFAULT_TOPBAR_SLOTS, MAX_TOPBAR_SLOTS } from '../../contracts/settings-contracts';
import { buildCordisSettingsJsonSchema, buildCordisSettingsTemplate } from '../../contracts/settings-template';
import { handleSettingsRoutes } from '../routes/settings-router';
import { SettingsRepository } from '../settings-repository';

describe('SettingsRepository (settings.json JSONC)', () => {
  it('retorna defaults quando settings.json não existe', () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'cordis-settings-'));
    try {
      const repo = new SettingsRepository(join(tempDir, 'settings.json'));
      const settings = repo.getSettings();
      expect(settings.version).toBe(1);
      expect(settings.topbar.slots).toEqual(DEFAULT_TOPBAR_SLOTS);
      expect(settings.media.previewStartMuted).toBe(true);
      expect(settings.bible.defaultVersion).toBe('ACF');
      expect(settings.performance.reduceMotionUi).toBe(false);
      expect('editor' in settings).toBe(false);
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('preserva comentários // ao atualizar slots via updateSettings', () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'cordis-settings-'));
    const filePath = join(tempDir, 'settings.json');
    try {
      const initial = buildCordisSettingsTemplate();
      writeFileSync(filePath, initial, 'utf-8');

      const repo = new SettingsRepository(filePath);
      const updated = repo.updateSettings({ topbar: { slots: ['bible', 'timer', 'trash'] } });
      expect(updated.topbar.slots).toEqual(['bible', 'timer', 'trash']);

      const savedRaw = readFileSync(filePath, 'utf-8');
      expect(savedRaw).toContain('// Configurações globais do Cordis');
      expect(savedRaw).toContain('// ── Projetor HDMI & Calibração');

      const reloaded = new SettingsRepository(filePath).getSettings();
      expect(reloaded.topbar.slots).toEqual(['bible', 'timer', 'trash']);
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('migra arquivos legados uma única vez quando settings.json ainda não existe', () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'cordis-settings-migrate-'));
    try {
      mkdirSync(join(tempDir, 'data'), { recursive: true });
      writeFileSync(
        join(tempDir, 'broadcast-settings.json'),
        JSON.stringify({
          lowerThirdStyle: 'banner',
          textAlignment: 'left',
          fontFamily: 'Inter',
          fontSize: 56,
          backgroundOpacity: 0.85,
        }),
        'utf-8',
      );
      writeFileSync(join(tempDir, 'data', 'cli-config.json'), JSON.stringify({ enabled: true, autoStart: true }));

      const settingsPath = join(tempDir, 'settings.json');
      const repo = new SettingsRepository(settingsPath);
      const loaded = repo.getSettings();

      expect(existsSync(settingsPath)).toBe(true);
      expect(loaded.broadcast.lowerThirdStyle).toBe('banner');
      expect(loaded.cli.autoStart).toBe(true);
      expect(readFileSync(settingsPath, 'utf-8')).toContain('// ── Broadcast / OBS Lower-Third');
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('rejeita slots duplicados ou acima do limite e faz fallback em JSONC corrompido', () => {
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

  it('gera JSON Schema válido de settings.json com uniqueItems e todas as seções', () => {
    const schema = buildCordisSettingsJsonSchema() as {
      properties: Record<string, unknown> & {
        version: { const: number };
        topbar: { properties: { slots: { maxItems: number; uniqueItems: boolean; items: { enum: string[] } } } };
      };
    };

    expect(schema.properties.version.const).toBe(1);
    expect(schema.properties.topbar.properties.slots.maxItems).toBe(MAX_TOPBAR_SLOTS);
    expect(schema.properties.topbar.properties.slots.uniqueItems).toBe(true);
    expect(schema.properties.topbar.properties.slots.items.enum).not.toContain('settings');
    expect(schema.properties.theme).toBeDefined();
    expect(schema.properties.projector).toBeDefined();
    expect(schema.properties.broadcast).toBeDefined();
    expect(schema.properties.bible).toBeDefined();
    expect(schema.properties.stage).toBeDefined();
    expect(schema.properties.editor).toBeUndefined();
    expect(schema.properties.performance).toBeDefined();
  });

  it('ignora chaves legadas removidas (editor, transições e slot settings) ao carregar settings.json', () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'cordis-settings-legacy-'));
    const filePath = join(tempDir, 'settings.json');
    try {
      writeFileSync(
        filePath,
        JSON.stringify({
          version: 1,
          topbar: { slots: ['bible', 'settings', 'timer'] },
          editor: { fontSize: 16, tabSize: 4, autoFormatOnPaste: false, errorLens: false },
          performance: { reduceMotionUi: true, disableProjectorTransitions: true },
          projector: { textTransition: 'blur', textTransitionMs: 300, mediaTransition: 'cube', mediaTransitionMs: 400 },
        }),
        'utf-8',
      );
      const loaded = new SettingsRepository(filePath).getSettings();
      expect(loaded.topbar.slots).toEqual(['bible', 'timer']);
      expect(loaded.performance.reduceMotionUi).toBe(true);
      expect('editor' in loaded).toBe(false);
      expect('disableProjectorTransitions' in loaded.performance).toBe(false);
      expect('textTransition' in loaded.projector).toBe(false);
      expect('mediaTransition' in loaded.projector).toBe(false);
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('expõe GET /api/settings/schema, /template e /raw pelo router', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'cordis-settings-route-'));
    try {
      const settingsRepo = new SettingsRepository(join(tempDir, 'settings.json'));
      const context = { settingsRepo } as ApiContext;

      const schemaReq = new Request('http://127.0.0.1:4040/api/settings/schema', { method: 'GET' });
      const schemaRes = await handleSettingsRoutes(schemaReq, new URL(schemaReq.url), context);
      expect(schemaRes?.status).toBe(200);

      const templateReq = new Request('http://127.0.0.1:4040/api/settings/template', { method: 'GET' });
      const templateRes = await handleSettingsRoutes(templateReq, new URL(templateReq.url), context);
      expect(templateRes?.status).toBe(200);
      const templateBody = (await templateRes?.json()) as { ok: boolean; data: { content: string } };
      expect(templateBody.data.content).toContain('// Configurações globais do Cordis');

      const rawSaveReq = new Request('http://127.0.0.1:4040/api/settings/raw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: '// comentário\n{ "topbar": { "slots": ["bible", "settings"] }, }\n' }),
      });
      const rawSaveRes = await handleSettingsRoutes(rawSaveReq, new URL(rawSaveReq.url), context);
      expect(rawSaveRes?.status).toBe(200);
      expect(settingsRepo.getRawText()).toContain('// comentário');
      expect(settingsRepo.getSettings().topbar.slots).toEqual(['bible']);
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
