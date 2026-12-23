/**
 * @module scripts/prepare-desktop-bundle
 * @description Compila UI, Broadcast e o sidecar Bun (`cordis-daemon`) para Windows ou Linux x64, preparando `src-tauri/{binaries,resources}`.
 */

import { chmodSync, cpSync, existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const MONOREPO_ROOT = resolve(import.meta.dir, '..');
const TAURI_DIR = join(MONOREPO_ROOT, 'apps', 'ui', 'src-tauri');
const RESOURCES_DIR = join(TAURI_DIR, 'resources');
const BINARIES_DIR = join(TAURI_DIR, 'binaries');

const BUNDLE_TARGET = {
  WIN_X64: 'win-x64',
  LINUX_X64: 'linux-x64',
} as const;

type BundleTarget = (typeof BUNDLE_TARGET)[keyof typeof BUNDLE_TARGET];

interface TargetSpec {
  bunTarget: string;
  sidecarFilename: string;
  cliFilename: string;
  executable: boolean;
}

const TARGET_SPECS: Record<BundleTarget, TargetSpec> = {
  [BUNDLE_TARGET.WIN_X64]: {
    bunTarget: 'bun-windows-x64',
    sidecarFilename: 'cordis-daemon-x86_64-pc-windows-msvc.exe',
    cliFilename: 'cordis.exe',
    executable: false,
  },
  [BUNDLE_TARGET.LINUX_X64]: {
    bunTarget: 'bun-linux-x64',
    sidecarFilename: 'cordis-daemon-x86_64-unknown-linux-gnu',
    cliFilename: 'cordis',
    executable: true,
  },
};

const NODE_PLATFORM = {
  WIN32: 'win32',
  LINUX: 'linux',
} as const;

function parseTarget(argv: string[]): BundleTarget {
  const explicitArg = argv.find(arg => arg.startsWith('--target='));
  const rawTarget = explicitArg?.slice('--target='.length).trim();

  if (rawTarget === BUNDLE_TARGET.WIN_X64 || rawTarget === BUNDLE_TARGET.LINUX_X64) {
    return rawTarget;
  }
  if (rawTarget) {
    throw new Error(`Target inválido: "${rawTarget}". Valores aceitos: ${Object.values(BUNDLE_TARGET).join(', ')}.`);
  }

  if (process.platform === NODE_PLATFORM.WIN32) {
    return BUNDLE_TARGET.WIN_X64;
  }
  if (process.platform === NODE_PLATFORM.LINUX) {
    return BUNDLE_TARGET.LINUX_X64;
  }
  throw new Error(`Plataforma "${process.platform}" não suportada sem --target explícito.`);
}

function runChecked(command: string[], label: string, target: BundleTarget): void {
  process.stdout.write(`[prepare-${target}] ${label}...\n`);
  const result = Bun.spawnSync(command, {
    cwd: MONOREPO_ROOT,
    stdout: 'inherit',
    stderr: 'inherit',
  });
  if (result.exitCode !== 0) {
    throw new Error(`${label} falhou com código de saída ${result.exitCode}`);
  }
}

function assertFileExists(filePath: string, label: string, target: BundleTarget): void {
  if (!existsSync(filePath)) {
    throw new Error(`Artefato obrigatório ausente (${label}): ${filePath}`);
  }
  const sizeMb = (statSync(filePath).size / (1024 * 1024)).toFixed(2);
  process.stdout.write(`[prepare-${target}] OK ${label}: ${sizeMb} MB (${filePath})\n`);
}

function main(): void {
  const target = parseTarget(process.argv.slice(2));
  const spec = TARGET_SPECS[target];
  const sidecarOutfile = join(BINARIES_DIR, spec.sidecarFilename);

  runChecked(['bun', 'run', 'build'], 'Compilando apps/ui e apps/broadcast', target);

  rmSync(RESOURCES_DIR, { recursive: true, force: true });
  rmSync(BINARIES_DIR, { recursive: true, force: true });
  mkdirSync(join(RESOURCES_DIR, 'ui'), { recursive: true });
  mkdirSync(join(RESOURCES_DIR, 'broadcast'), { recursive: true });
  mkdirSync(join(RESOURCES_DIR, 'seeds'), { recursive: true });
  mkdirSync(join(RESOURCES_DIR, 'cli'), { recursive: true });
  mkdirSync(BINARIES_DIR, { recursive: true });

  cpSync(join(MONOREPO_ROOT, 'apps', 'ui', 'dist'), join(RESOURCES_DIR, 'ui'), { recursive: true });
  cpSync(join(MONOREPO_ROOT, 'apps', 'broadcast', 'dist'), join(RESOURCES_DIR, 'broadcast'), { recursive: true });
  cpSync(join(MONOREPO_ROOT, 'slices', 'bible', 'pt_acrf.bib'), join(RESOURCES_DIR, 'seeds', 'pt_acrf.bib'));
  const backgroundsSeedSrc = join(MONOREPO_ROOT, 'assets', 'media', 'backgrounds');
  if (existsSync(backgroundsSeedSrc)) {
    cpSync(backgroundsSeedSrc, join(RESOURCES_DIR, 'backgrounds'), { recursive: true });
  }

  runChecked(
    [
      'bun',
      'build',
      '--compile',
      `--target=${spec.bunTarget}`,
      '--define',
      'process.env.NODE_ENV=\'"production"\'',
      join(MONOREPO_ROOT, 'apps', 'daemon', 'src', 'index.ts'),
      '--outfile',
      sidecarOutfile,
    ],
    `Compilando sidecar ${spec.bunTarget} cordis-daemon via bun build --compile`,
    target,
  );

  if (spec.executable) {
    chmodSync(sidecarOutfile, 0o755);
  }

  const cliOutfile = join(RESOURCES_DIR, 'cli', spec.cliFilename);
  runChecked(
    [
      'bun',
      'build',
      '--compile',
      `--target=${spec.bunTarget}`,
      '--define',
      'process.env.NODE_ENV=\'"production"\'',
      join(MONOREPO_ROOT, 'apps', 'daemon', 'src', 'cli.ts'),
      '--outfile',
      cliOutfile,
    ],
    `Compilando CLI ${spec.bunTarget} ${spec.cliFilename} via bun build --compile`,
    target,
  );

  if (spec.executable) {
    chmodSync(cliOutfile, 0o755);
  }

  assertFileExists(join(RESOURCES_DIR, 'ui', 'index.html'), 'resources/ui/index.html', target);
  assertFileExists(join(RESOURCES_DIR, 'broadcast', 'index.html'), 'resources/broadcast/index.html', target);
  assertFileExists(join(RESOURCES_DIR, 'seeds', 'pt_acrf.bib'), 'resources/seeds/pt_acrf.bib', target);
  assertFileExists(sidecarOutfile, `binaries/${spec.sidecarFilename}`, target);
  assertFileExists(cliOutfile, `resources/cli/${spec.cliFilename}`, target);
}

main();
