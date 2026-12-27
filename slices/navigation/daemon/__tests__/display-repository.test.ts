import { describe, it, expect, beforeAll, afterAll } from 'bun:test';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { DisplayRepository, DEFAULT_BROADCAST_SETTINGS } from '../display-repository';
import { DEFAULT_GLOBAL_THEME, DEFAULT_PROJECTOR_CONFIG } from '../../contracts/projector-contracts';

describe('DisplayRepository', () => {
  let tempDir = '';
  let testConfigPath = '';

  beforeAll(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'cordis-display-repo-'));
    testConfigPath = join(tempDir, 'broadcast-settings.json');
  });

  afterAll(() => {
    if (tempDir && existsSync(tempDir)) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('deve carregar as configurações padrão se o arquivo não existir', () => {
    const repo = new DisplayRepository(testConfigPath);
    expect(repo.getBroadcastSettings()).toEqual(DEFAULT_BROADCAST_SETTINGS);
    expect(repo.getProjectorConfig()).toEqual(DEFAULT_PROJECTOR_CONFIG);
    expect(repo.getGlobalTheme()).toEqual(DEFAULT_GLOBAL_THEME);
  });

  it('deve salvar e persistir as configurações de broadcast de forma atômica', () => {
    const repo = new DisplayRepository(testConfigPath);
    const newSettings = {
      lowerThirdStyle: 'banner' as const,
      textAlignment: 'left' as const,
      fontFamily: 'Roboto',
      fontSize: 60,
      fontWeight: 'semibold' as const,
      textColor: '#FACC15',
      backgroundOpacity: 1,
    };

    repo.saveBroadcastSettings(newSettings);
    expect(existsSync(join(tempDir, 'settings.json'))).toBe(true);

    const reloadedRepo = new DisplayRepository(testConfigPath);
    expect(reloadedRepo.getBroadcastSettings()).toEqual(newSettings);

    let broadcastNotified = 0;
    const unsubscribe = reloadedRepo.subscribe(() => {
      broadcastNotified += 1;
    });
    reloadedRepo.saveBroadcastSettings({ ...newSettings, fontSize: 54 });
    unsubscribe();
    expect(broadcastNotified).toBe(1);
  });

  it('deve retornar as configurações padrão se o arquivo JSON de broadcast for inválido', () => {
    if (!existsSync(tempDir)) {
      mkdirSync(tempDir, { recursive: true });
    }
    writeFileSync(join(tempDir, 'settings.json'), '{"broadcast": {"fontSize": 200}}');

    const repo = new DisplayRepository(testConfigPath);
    expect(repo.loadBroadcastSettings()).toEqual(DEFAULT_BROADCAST_SETTINGS);
  });

  it('deve salvar e recarregar configurações de calibração do projetor e Tema Global e notificar ouvintes', () => {
    const repo = new DisplayRepository(testConfigPath);
    let notifiedSnapshots = 0;
    const unsubscribe = repo.subscribe(() => {
      notifiedSnapshots += 1;
    });

    const savedProjector = repo.saveProjectorConfig({
      ...DEFAULT_PROJECTOR_CONFIG,
      targetMonitorId: 'hdmi-2',
      fontSizeScale: 1.25,
      resolution: { width: 1280, height: 720 },
      calibration: { offsetX: 25, offsetY: -40, scaleX: 0.95, scaleY: 0.95 },
    });

    const savedTheme = repo.saveGlobalTheme({
      ...DEFAULT_GLOBAL_THEME,
      defaultBackground: {
        type: 'image',
        source: '/api/media/stream/bg-cross',
        loop: false,
        muted: true,
      },
      bibleBackground: {
        type: 'color',
        source: '#111827',
        loop: false,
        muted: true,
      },
      textColor: '#FDE047',
    });

    unsubscribe();
    expect(notifiedSnapshots).toBe(2);

    const reloaded = new DisplayRepository(testConfigPath);
    expect(reloaded.getProjectorConfig()).toEqual(savedProjector);
    expect(reloaded.getGlobalTheme()).toEqual(savedTheme);
  });
});
