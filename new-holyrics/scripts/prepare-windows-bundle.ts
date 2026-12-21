/**
 * @module scripts/prepare-windows-bundle
 * @description Compila UI, Broadcast e o sidecar Bun Windows (`lumen-daemon`), preparando `src-tauri/{binaries,resources}`.
 */

import { cpSync, existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const MONOREPO_ROOT = resolve(import.meta.dir, '..');
const TAURI_DIR = join(MONOREPO_ROOT, 'apps', 'ui', 'src-tauri');
const RESOURCES_DIR = join(TAURI_DIR, 'resources');
const BINARIES_DIR = join(TAURI_DIR, 'binaries');
const SIDECAR_TARGET = 'bun-windows-x64';
const SIDECAR_FILENAME = 'lumen-daemon-x86_64-pc-windows-msvc.exe';
const SIDECAR_OUTFILE = join(BINARIES_DIR, SIDECAR_FILENAME);

function runChecked(command: string[], label: string): void {
  process.stdout.write(`[prepare-win] ${label}...\n`);
  const result = Bun.spawnSync(command, {
    cwd: MONOREPO_ROOT,
    stdout: 'inherit',
    stderr: 'inherit',
  });
  if (result.exitCode !== 0) {
    throw new Error(`${label} falhou com código de saída ${result.exitCode}`);
  }
}

function assertFileExists(filePath: string, label: string): void {
  if (!existsSync(filePath)) {
    throw new Error(`Artefato obrigatório ausente (${label}): ${filePath}`);
  }
  const sizeMb = (statSync(filePath).size / (1024 * 1024)).toFixed(2);
  process.stdout.write(`[prepare-win] OK ${label}: ${sizeMb} MB (${filePath})\n`);
}

function main(): void {
  runChecked(['bun', 'run', 'build'], 'Compilando apps/ui e apps/broadcast');

  rmSync(RESOURCES_DIR, { recursive: true, force: true });
  rmSync(BINARIES_DIR, { recursive: true, force: true });
  mkdirSync(join(RESOURCES_DIR, 'ui'), { recursive: true });
  mkdirSync(join(RESOURCES_DIR, 'broadcast'), { recursive: true });
  mkdirSync(join(RESOURCES_DIR, 'seeds'), { recursive: true });
  mkdirSync(BINARIES_DIR, { recursive: true });

  cpSync(join(MONOREPO_ROOT, 'apps', 'ui', 'dist'), join(RESOURCES_DIR, 'ui'), { recursive: true });
  cpSync(join(MONOREPO_ROOT, 'apps', 'broadcast', 'dist'), join(RESOURCES_DIR, 'broadcast'), { recursive: true });
  cpSync(join(MONOREPO_ROOT, 'slices', 'bible', 'pt_acrf.bib'), join(RESOURCES_DIR, 'seeds', 'pt_acrf.bib'));

  runChecked(
    [
      'bun',
      'build',
      '--compile',
      `--target=${SIDECAR_TARGET}`,
      '--define',
      'process.env.NODE_ENV=\'"production"\'',
      join(MONOREPO_ROOT, 'apps', 'daemon', 'src', 'index.ts'),
      '--outfile',
      SIDECAR_OUTFILE,
    ],
    'Compilando sidecar Windows lumen-daemon via bun build --compile',
  );

  assertFileExists(join(RESOURCES_DIR, 'ui', 'index.html'), 'resources/ui/index.html');
  assertFileExists(join(RESOURCES_DIR, 'broadcast', 'index.html'), 'resources/broadcast/index.html');
  assertFileExists(join(RESOURCES_DIR, 'seeds', 'pt_acrf.bib'), 'resources/seeds/pt_acrf.bib');
  assertFileExists(SIDECAR_OUTFILE, 'binaries/lumen-daemon sidecar');
}

main();
