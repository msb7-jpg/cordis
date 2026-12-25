import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { RemoteAuthManager } from '../remote-auth';

describe('RemoteAuthManager (RF-26A, RF-26B)', () => {
  let tempDir = '';
  let configPath = '';

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'cordis-remote-auth-'));
    configPath = join(tempDir, 'remote-config.json');
  });

  afterEach(() => {
    if (tempDir && existsSync(tempDir)) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('validates tokens and enforces role permissions between preacher and operator', () => {
    const manager = new RemoteAuthManager(4040, 3000, configPath);
    const info = manager.getPairingInfo();

    expect(info.preacherToken.startsWith('prc_')).toBe(true);
    expect(info.operatorToken.startsWith('opr_')).toBe(true);
    expect(info.preacherToken).not.toBe(info.operatorToken);

    // Missing or invalid token
    expect(manager.authorizeCommand(null, { type: 'NAV_NEXT' }).authorized).toBe(false);
    expect(manager.authorizeCommand('invalid', { type: 'NAV_NEXT' }).authorized).toBe(false);

    // Preacher can only navigate slides
    expect(manager.authorizeCommand(info.preacherToken, { type: 'NAV_NEXT' }).authorized).toBe(true);
    expect(manager.authorizeCommand(info.preacherToken, { type: 'NAV_PREV' }).authorized).toBe(true);
    expect(manager.authorizeCommand(info.preacherToken, { type: 'NAV_GOTO', slideIndex: 1 }).authorized).toBe(true);
    expect(
      manager.authorizeCommand(info.preacherToken, {
        type: 'TOGGLE_OUTPUT_CONTROL',
        target: 'blackout',
      }).authorized,
    ).toBe(false);

    // Operator can execute any FSM action
    expect(manager.authorizeCommand(info.operatorToken, { type: 'NAV_NEXT' }).authorized).toBe(true);
    expect(
      manager.authorizeCommand(info.operatorToken, {
        type: 'TOGGLE_OUTPUT_CONTROL',
        target: 'blackout',
      }).authorized,
    ).toBe(true);

    // Token rotation invalidates old tokens
    const oldPreacher = info.preacherToken;
    const rotated = manager.rotateTokens();
    expect(rotated.preacherToken).not.toBe(oldPreacher);
    expect(manager.authorizeCommand(oldPreacher, { type: 'NAV_NEXT' }).authorized).toBe(false);
    expect(manager.authorizeCommand(rotated.preacherToken, { type: 'NAV_NEXT' }).authorized).toBe(true);
  });

  it('rejeita tokens vazios/com espaços e bloqueia comandos fora do papel preacher', () => {
    const manager = new RemoteAuthManager(4040, 3000, configPath);
    const info = manager.getPairingInfo();

    expect(manager.authorizeCommand('', { type: 'NAV_NEXT' }).authorized).toBe(false);
    expect(manager.authorizeCommand('   ', { type: 'NAV_NEXT' }).authorized).toBe(false);
    expect(manager.authorizeCommand(info.preacherToken, { type: 'CLEAR_SCREEN' }).authorized).toBe(false);
    expect(manager.authorizeCommand(info.preacherToken, { type: 'CLEAR_OUTPUT_CONTROL' }).authorized).toBe(false);
  });

  it('respeita autoStart no boot em todas as combinações e bloqueia tokens quando desligado', () => {
    const writer = new RemoteAuthManager(4040, 3000, configPath);
    writer.updateConfig({ enabled: true, autoStart: false });

    const bootedOff = new RemoteAuthManager(4040, 3000, configPath);
    expect(bootedOff.getConfig().enabled).toBe(false);
    const offTokens = bootedOff.getPairingInfo();
    expect(bootedOff.verifyToken(offTokens.operatorToken).valid).toBe(false);
    expect(bootedOff.verifyToken(offTokens.operatorToken).enabled).toBe(false);
    expect(bootedOff.authorizeCommand(offTokens.preacherToken, { type: 'NAV_NEXT' }).authorized).toBe(false);

    bootedOff.updateConfig({ enabled: false, autoStart: true });
    const bootedOn = new RemoteAuthManager(4040, 3000, configPath);
    expect(bootedOn.getConfig().enabled).toBe(true);
    const onTokens = bootedOn.getPairingInfo();
    expect(bootedOn.verifyToken(onTokens.operatorToken).valid).toBe(true);

    // Desligar ao vivo bloqueia imediatamente
    bootedOn.updateConfig({ enabled: false });
    expect(bootedOn.verifyToken(onTokens.operatorToken).valid).toBe(false);
    expect(bootedOn.authorizeCommand(onTokens.operatorToken, { type: 'NAV_NEXT' }).authorized).toBe(false);
  });

  it('usa padrão seguro quando remote-config.json está corrompido', () => {
    writeFileSync(configPath, '{broken-json', 'utf-8');
    const manager = new RemoteAuthManager(4040, 3000, configPath);
    expect(manager.getConfig()).toEqual({ enabled: true, autoStart: true, selectedHost: 'auto' });
  });
});
