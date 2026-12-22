/**
 * @module scripts/generate-latest-json
 * @description Gera o manifesto unificado `latest.json` do Tauri Updater combinando artefatos Windows (NSIS) e Linux (AppImage) do GitHub Releases.
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const ROOT_DIR = resolve(import.meta.dir, '..');
const TAURI_DIR = join(ROOT_DIR, 'apps', 'ui', 'src-tauri');
const DEFAULT_WINDOWS_DIR = join(TAURI_DIR, 'target', 'release', 'bundle', 'nsis');
const DEFAULT_LINUX_DIR = join(TAURI_DIR, 'target', 'release', 'bundle', 'appimage');
const DEFAULT_OUTPUT_PATH = join(ROOT_DIR, 'dist-release', 'latest.json');
const REPO_SLUG = 'msb7-jpg/holyrics-analysis';

const UPDATER_PLATFORM = {
  WINDOWS_X64: 'windows-x86_64',
  LINUX_X64: 'linux-x86_64',
} as const;

type UpdaterPlatformKey = (typeof UPDATER_PLATFORM)[keyof typeof UPDATER_PLATFORM];

interface PlatformEntry {
  signature: string;
  url: string;
}

interface ParsedCliOptions {
  windowsDir?: string;
  linuxDir?: string;
  outputPath: string;
}

function readOptionValue(argv: string[], flag: string): string | undefined {
  const index = argv.indexOf(flag);
  if (index === -1) return undefined;
  const value = argv[index + 1];
  if (!value || value.startsWith('--')) {
    throw new Error(`Valor ausente para o argumento ${flag}`);
  }
  return value;
}

function parseCliOptions(argv: string[]): ParsedCliOptions {
  const explicitWindowsDir = readOptionValue(argv, '--windows-dir');
  const explicitLinuxDir = readOptionValue(argv, '--linux-dir');
  const explicitOutput = readOptionValue(argv, '--output');

  if (explicitWindowsDir || explicitLinuxDir) {
    return {
      windowsDir: explicitWindowsDir ? resolve(explicitWindowsDir) : undefined,
      linuxDir: explicitLinuxDir ? resolve(explicitLinuxDir) : undefined,
      outputPath: explicitOutput ? resolve(explicitOutput) : DEFAULT_OUTPUT_PATH,
    };
  }

  return {
    windowsDir: existsSync(DEFAULT_WINDOWS_DIR) ? DEFAULT_WINDOWS_DIR : undefined,
    linuxDir: existsSync(DEFAULT_LINUX_DIR) ? DEFAULT_LINUX_DIR : undefined,
    outputPath: explicitOutput ? resolve(explicitOutput) : DEFAULT_OUTPUT_PATH,
  };
}

function resolvePlatformEntry(
  directory: string,
  suffix: string,
  label: string,
  releaseTag: string,
): PlatformEntry {
  if (!existsSync(directory)) {
    throw new Error(`Diretório ${label} não encontrado em: ${directory}`);
  }

  const files = readdirSync(directory);
  const artifactFile = files.find(file => file.endsWith(suffix));
  const sigFile = artifactFile ? `${artifactFile}.sig` : undefined;

  if (!artifactFile || !sigFile || !files.includes(sigFile)) {
    throw new Error(`Artefato (${suffix}) ou assinatura .sig ausentes em ${directory}. Arquivos: ${files.join(', ')}`);
  }

  const signature = readFileSync(join(directory, sigFile), 'utf8').trim();
  const downloadUrl = `https://github.com/${REPO_SLUG}/releases/download/${releaseTag}/${encodeURIComponent(artifactFile)}`;

  return { signature, url: downloadUrl };
}

function main(): void {
  const options = parseCliOptions(process.argv.slice(2));
  const tauriConfig = JSON.parse(readFileSync(join(TAURI_DIR, 'tauri.conf.json'), 'utf8')) as {
    version: string;
  };

  const rawTag = process.env.GITHUB_REF_NAME?.trim();
  const version = rawTag && rawTag.startsWith('v') ? rawTag.slice(1) : tauriConfig.version;
  const releaseTag = rawTag && rawTag.startsWith('v') ? rawTag : `v${version}`;

  const platforms: Partial<Record<UpdaterPlatformKey, PlatformEntry>> = {};

  if (options.windowsDir) {
    platforms[UPDATER_PLATFORM.WINDOWS_X64] = resolvePlatformEntry(
      options.windowsDir,
      '-setup.exe',
      'Windows NSIS',
      releaseTag,
    );
  }

  if (options.linuxDir) {
    platforms[UPDATER_PLATFORM.LINUX_X64] = resolvePlatformEntry(
      options.linuxDir,
      '.AppImage',
      'Linux AppImage',
      releaseTag,
    );
  }

  const platformKeys = Object.keys(platforms) as UpdaterPlatformKey[];
  if (platformKeys.length === 0) {
    throw new Error('Nenhum artefato encontrado. Informe --windows-dir e/ou --linux-dir.');
  }

  const manifest = {
    version,
    notes: `Atualização do LumenLite v${version}`,
    pub_date: new Date().toISOString(),
    platforms,
  };

  mkdirSync(dirname(options.outputPath), { recursive: true });
  writeFileSync(options.outputPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  process.stdout.write(`Generated ${options.outputPath} (${platformKeys.join(', ')})\n`);
}

main();
