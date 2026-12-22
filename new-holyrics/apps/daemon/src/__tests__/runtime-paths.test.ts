import { afterEach, describe, expect, it } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolveRuntimePaths } from '../runtime-paths';

describe('resolveRuntimePaths', () => {
  const tempDirs: string[] = [];

  function createTempDir(prefix: string): string {
    const dir = mkdtempSync(join(tmpdir(), prefix));
    tempDirs.push(dir);
    return dir;
  }

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      if (existsSync(dir)) {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  });

  it('derives all writable paths inside LUMEN_DATA_DIR and creates the directory', () => {
    const baseDir = createTempDir('lumen-paths-');
    const dataDir = join(baseDir, 'nested', 'user-data');

    const paths = resolveRuntimePaths({ LUMEN_DATA_DIR: dataDir });

    expect(existsSync(dataDir)).toBe(true);
    expect(paths.dataDir).toBe(dataDir);
    expect(paths.dbPath).toBe(join(dataDir, 'lumenlite.db'));
    expect(paths.liturgyPath).toBe(join(dataDir, 'culto.json'));
    expect(paths.mediaDir).toBe(join(dataDir, 'assets', 'media'));
    expect(paths.thumbCacheDir).toBe(join(dataDir, '.lumen-cache', 'thumbs'));
    expect(paths.pptxFilesDir).toBe(join(dataDir, 'assets', 'media', 'files'));
    expect(paths.remoteConfigPath).toBe(join(dataDir, 'data', 'remote-config.json'));
    expect(paths.ffmpegBinaryPath).toBe('ffmpeg');
  });

  it('prefers bundled resources for ui, broadcast, and bible seed when present', () => {
    const dataDir = createTempDir('lumen-data-');
    const resourcesDir = createTempDir('lumen-res-');
    const uiDir = join(resourcesDir, 'ui');
    const broadcastDir = join(resourcesDir, 'broadcast');
    const seedsDir = join(resourcesDir, 'seeds');
    const backgroundsDir = join(resourcesDir, 'backgrounds');
    const binDir = join(dataDir, 'bin');

    mkdirSync(uiDir, { recursive: true });
    mkdirSync(broadcastDir, { recursive: true });
    mkdirSync(seedsDir, { recursive: true });
    mkdirSync(backgroundsDir, { recursive: true });
    mkdirSync(binDir, { recursive: true });

    const localFfmpeg = join(binDir, process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg');
    writeFileSync(join(uiDir, 'index.html'), '<html></html>');
    writeFileSync(join(broadcastDir, 'index.html'), '<html></html>');
    writeFileSync(join(seedsDir, 'pt_acrf.bib'), 'seed');
    writeFileSync(localFfmpeg, 'bin');

    const paths = resolveRuntimePaths({
      LUMEN_DATA_DIR: dataDir,
      LUMEN_RESOURCES_DIR: resourcesDir,
    });

    expect(paths.uiDistDir).toBe(uiDir);
    expect(paths.broadcastDistDir).toBe(broadcastDir);
    expect(paths.bibleSeedPath).toBe(join(seedsDir, 'pt_acrf.bib'));
    expect(paths.backgroundsSeedDir).toBe(backgroundsDir);
    expect(paths.ffmpegBinaryPath).toBe(localFfmpeg);
  });

  it('returns null static dirs when index.html is missing', () => {
    const dataDir = createTempDir('lumen-data-');
    const resourcesDir = createTempDir('lumen-empty-res-');

    const paths = resolveRuntimePaths({
      LUMEN_DATA_DIR: dataDir,
      LUMEN_RESOURCES_DIR: resourcesDir,
    });

    expect(paths.uiDistDir).toBeNull();
    expect(paths.broadcastDistDir).toBeNull();
  });
});
