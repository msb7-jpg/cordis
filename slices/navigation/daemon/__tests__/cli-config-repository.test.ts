import { afterEach, describe, expect, it } from 'bun:test';
import { existsSync, unlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CliConfigRepository } from '../cli-config-repository';

const TEST_CONFIG_PATH = resolve(import.meta.dir, 'test-cli-config.json');

describe('CliConfigRepository', () => {
  afterEach(() => {
    if (existsSync(TEST_CONFIG_PATH)) {
      unlinkSync(TEST_CONFIG_PATH);
    }
    const tempPath = `${TEST_CONFIG_PATH}.tmp`;
    if (existsSync(tempPath)) {
      unlinkSync(tempPath);
    }
  });

  it('retorna padrão seguro (enabled: false) quando arquivo não existe', () => {
    const repo = new CliConfigRepository(TEST_CONFIG_PATH);
    expect(repo.getConfig()).toEqual({ enabled: false, autoStart: false });
  });

  it('retorna padrão seguro quando arquivo JSON está corrompido', () => {
    writeFileSync(TEST_CONFIG_PATH, '{invalid json', 'utf-8');
    const repo = new CliConfigRepository(TEST_CONFIG_PATH);
    expect(repo.getConfig()).toEqual({ enabled: false, autoStart: false });
  });

  it('salva e recarrega configuração validada de forma atômica', () => {
    const writer = new CliConfigRepository(TEST_CONFIG_PATH);
    const saved = writer.saveConfig({ enabled: true, autoStart: true });
    expect(saved).toEqual({ enabled: true, autoStart: true });

    const reader = new CliConfigRepository(TEST_CONFIG_PATH);
    expect(reader.getConfig()).toEqual({ enabled: true, autoStart: true });
  });

  it('desabilita enabled no boot quando autoStart é false', () => {
    const writer = new CliConfigRepository(TEST_CONFIG_PATH);
    writer.saveConfig({ enabled: true, autoStart: false });

    const reader = new CliConfigRepository(TEST_CONFIG_PATH);
    expect(reader.getConfig()).toEqual({ enabled: false, autoStart: false });
  });

  it('mescla atualizações parciais via updateConfig sem perder campos existentes', () => {
    const repo = new CliConfigRepository(TEST_CONFIG_PATH);
    expect(repo.updateConfig({ autoStart: true })).toEqual({ enabled: false, autoStart: true });
    expect(repo.updateConfig({ enabled: true })).toEqual({ enabled: true, autoStart: true });
  });
});
