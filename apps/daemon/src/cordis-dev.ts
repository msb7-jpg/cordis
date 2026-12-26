#!/usr/bin/env bun
/**
 * @module cordis/daemon/cordis-dev
 * @description Lançador global (`cordis-dev`) do ambiente de desenvolvimento local do Cordis sem colidir com o binário `cordis` instalado.
 *
 * ## Uso:
 * - `cordis-dev`           → Sobe Daemon (`:4040`) + UI (`:3000`) a partir de qualquer diretório.
 * - `cordis-dev cli ...`   → Executa a CLI local do repositório (`apps/daemon/src/cli.ts`).
 */

import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const REPO_ROOT = resolve(import.meta.dir, '../../..');
const LOCAL_CLI_PATH = resolve(import.meta.dir, 'cli.ts');
const CLI_SUBCOMMAND = 'cli' as const;
const cliArgs = Bun.argv.slice(2);

const isCliSubcommand = cliArgs[0] === CLI_SUBCOMMAND;
const spawnArgs = isCliSubcommand ? [LOCAL_CLI_PATH, ...cliArgs.slice(1)] : ['run', 'dev'];

const child = spawn('bun', spawnArgs, {
  cwd: isCliSubcommand ? process.cwd() : REPO_ROOT,
  stdio: 'inherit',
  env: process.env,
});

const forwardSignal = (signal: NodeJS.Signals) => {
  if (!child.killed) {
    child.kill(signal);
  }
};

process.on('SIGINT', () => forwardSignal('SIGINT'));
process.on('SIGTERM', () => forwardSignal('SIGTERM'));

child.on('exit', exitCode => {
  process.exit(exitCode ?? 0);
});
