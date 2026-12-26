import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CliConfigRepository } from '../cli-config-repository';

describe('CliConfigRepository', () => {
  let tempDir = '';
  let testConfigPath = '';

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'cordis-cli-cfg-'));
    testConfigPath = join(tempDir, 'cli-config.json');
  });

  afterEach(() => {
    if (tempDir && existsSync(tempDir)) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('retorna padrão seguro (enabled: false) quando arquivo não existe', () => {
    const repo = new CliConfigRepository(testConfigPath);
    expect(repo.getConfig()).toEqual({ enabled: false, autoStart: false });
  });

  it('retorna padrão seguro quando arquivo JSON está corrompido', () => {
    writeFileSync(join(tempDir, 'settings.json'), '{invalid json', 'utf-8');
    const repo = new CliConfigRepository(testConfigPath);
    expect(repo.getConfig()).toEqual({ enabled: false, autoStart: false });
  });

  it('salva e recarrega configuração validada de forma atômica', () => {
    const writer = new CliConfigRepository(testConfigPath);
    const saved = writer.saveConfig({ enabled: true, autoStart: true });
    expect(saved).toEqual({ enabled: true, autoStart: true });

    const reader = new CliConfigRepository(testConfigPath);
    expect(reader.getConfig()).toEqual({ enabled: true, autoStart: true });
  });

  it('desabilita enabled no boot quando autoStart é false mesmo se enabled foi salvo como true', () => {
    const writer = new CliConfigRepository(testConfigPath);
    writer.saveConfig({ enabled: true, autoStart: false });

    const reader = new CliConfigRepository(testConfigPath);
    expect(reader.getConfig()).toEqual({ enabled: false, autoStart: false });
  });

  it('habilita enabled no boot quando autoStart é true mesmo se enabled foi salvo como false', () => {
    const writer = new CliConfigRepository(testConfigPath);
    writer.saveConfig({ enabled: false, autoStart: true });

    const reader = new CliConfigRepository(testConfigPath);
    expect(reader.getConfig()).toEqual({ enabled: true, autoStart: true });
  });

  it('retorna padrão seguro quando JSON é válido mas não respeita o schema Zod', () => {
    writeFileSync(join(tempDir, 'settings.json'), JSON.stringify({ cli: { enabled: 'sim', autoStart: 123 } }), 'utf-8');
    const repo = new CliConfigRepository(testConfigPath);
    expect(repo.getConfig()).toEqual({ enabled: false, autoStart: false });
  });

  it('mescla atualizações parciais via updateConfig sem perder campos existentes', () => {
    const repo = new CliConfigRepository(testConfigPath);
    expect(repo.updateConfig({ autoStart: true })).toEqual({ enabled: false, autoStart: true });
    expect(repo.updateConfig({ enabled: true })).toEqual({ enabled: true, autoStart: true });
  });
});
