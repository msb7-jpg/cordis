/**
 * @module cordis/daemon/runtime-paths
 * @description Resolução centralizada de diretórios graváveis, recursos empacotados e binários opcionais do daemon.
 */

import { existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const WINDOWS_PLATFORM = 'win32' as const;

/**
 * Caminhos absolutos resolvidos para persistência e recursos de runtime do daemon Cordis.
 */
interface DaemonRuntimePaths {
  dataDir: string;
  resourcesDir: string | null;
  dbPath: string;
  liturgyPath: string;
  automationPath: string;
  keymapPath: string;
  mediaPlaylistsPath: string;
  mediaPlayerStatePath: string;
  mediaDir: string;
  thumbCacheDir: string;
  displaySettingsPath: string;
  settingsPath: string;
  cliConfigPath: string;
  remoteConfigPath: string;
  pptxDecksPath: string;
  pptxFilesDir: string;
  bibleSeedPath: string;
  backgroundsSeedDir: string;
  uiDistDir: string | null;
  broadcastDistDir: string | null;
  ffmpegBinaryPath: string;
}

function resolveStaticDistDir(explicitDir: string | undefined, fallbackDir: string | null): string | null {
  const candidates = [explicitDir, fallbackDir].filter((value): value is string => Boolean(value));
  for (const candidate of candidates) {
    const absoluteDir = resolve(candidate);
    if (existsSync(join(absoluteDir, 'index.html'))) {
      return absoluteDir;
    }
  }
  return null;
}

function resolveBibleSeedPath(resourcesDir: string | null): string {
  if (resourcesDir) {
    const bundledSeedPath = join(resourcesDir, 'seeds', 'pt_acrf.bib');
    if (existsSync(bundledSeedPath)) {
      return bundledSeedPath;
    }
  }
  return resolve(import.meta.dir, '../../../slices/bible/pt_acrf.bib');
}

function resolveBackgroundsSeedDir(resourcesDir: string | null): string {
  if (resourcesDir) {
    const bundledBackgroundsDir = join(resourcesDir, 'backgrounds');
    if (existsSync(bundledBackgroundsDir)) {
      return bundledBackgroundsDir;
    }
  }
  return resolve(import.meta.dir, '../../../assets/media/backgrounds');
}

function resolveFfmpegBinaryPath(dataDir: string): string {
  const binaryName = process.platform === WINDOWS_PLATFORM ? 'ffmpeg.exe' : 'ffmpeg';
  const localBinaryPath = join(dataDir, 'bin', binaryName);
  return existsSync(localBinaryPath) ? localBinaryPath : 'ffmpeg';
}

/**
 * Resolve e garante a existência do diretório de dados e deriva todos os caminhos do daemon.
 *
 * @param env - Mapa de variáveis de ambiente (padrão: `process.env`).
 * @returns Caminhos absolutos prontos para injeção nos repositórios e roteadores.
 */
export function resolveRuntimePaths(env: NodeJS.ProcessEnv = process.env): DaemonRuntimePaths {
  const dataDir = resolve(env.CORDIS_DATA_DIR || process.cwd());
  if (!existsSync(dataDir)) {
    mkdirSync(dataDir, { recursive: true });
  }

  const resourcesDir = env.CORDIS_RESOURCES_DIR ? resolve(env.CORDIS_RESOURCES_DIR) : null;
  const uiDistDir = resolveStaticDistDir(env.CORDIS_UI_DIST, resourcesDir ? join(resourcesDir, 'ui') : null);
  const broadcastDistDir = resolveStaticDistDir(
    env.CORDIS_BROADCAST_DIST,
    resourcesDir ? join(resourcesDir, 'broadcast') : null,
  );

  return {
    dataDir,
    resourcesDir,
    dbPath: join(dataDir, 'cordis.db'),
    liturgyPath: join(dataDir, 'culto.json'),
    automationPath: join(dataDir, 'automation.json'),
    keymapPath: join(dataDir, 'keybindings.json'),
    mediaPlaylistsPath: join(dataDir, 'media-playlists.json'),
    mediaPlayerStatePath: join(dataDir, 'data', 'media-player-state.json'),
    mediaDir: join(dataDir, 'assets', 'media'),
    thumbCacheDir: join(dataDir, '.cordis-cache', 'thumbs'),
    displaySettingsPath: join(dataDir, 'broadcast-settings.json'),
    settingsPath: join(dataDir, 'settings.json'),
    cliConfigPath: join(dataDir, 'data', 'cli-config.json'),
    remoteConfigPath: join(dataDir, 'data', 'remote-config.json'),
    pptxDecksPath: join(dataDir, 'data', 'pptx-decks.json'),
    pptxFilesDir: join(dataDir, 'assets', 'media', 'files'),
    bibleSeedPath: resolveBibleSeedPath(resourcesDir),
    backgroundsSeedDir: resolveBackgroundsSeedDir(resourcesDir),
    uiDistDir,
    broadcastDistDir,
    ffmpegBinaryPath: resolveFfmpegBinaryPath(dataDir),
  };
}
