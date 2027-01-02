#!/usr/bin/env bun
/**
 * @module cordis/daemon/cli
 * @description Interface de linha de comando (CLI) headless baseada em Commander para controle e automação do Cordis.
 */

import { Command, CommanderError } from 'commander';
import { registerAutomationCommands } from './cli/automation-commands';
import { exitWithCliError, resolveFallbackContext, verifyCliReady } from './cli/client';
import { registerContentCommands } from './cli/content-commands';
import { registerLogsCommand } from './cli/logs-command';
import { registerProjectionCommands } from './cli/projection-commands';
import { registerSettingsCommands } from './cli/settings-commands';
import { registerSystemCommands } from './cli/system-commands';

const GLOBAL_VALUE_FLAGS = new Set(['--url']);
const HELP_FLAGS = new Set(['--help', '-h']);
const JSON_FLAGS = new Set(['--json', '-j']);

function hasCommandPositional(rawArgs: string[]): boolean {
  for (let index = 0; index < rawArgs.length; index += 1) {
    const token = rawArgs[index] ?? '';
    if (GLOBAL_VALUE_FLAGS.has(token)) {
      index += 1;
      continue;
    }
    if (HELP_FLAGS.has(token) || JSON_FLAGS.has(token)) continue;
    return !token.startsWith('-');
  }
  return false;
}

function cleanCommanderMessage(rawMessage: string): string {
  return rawMessage.replace(/^error:\s*/i, '').trim();
}

function buildCliProgram(): Command {
  const program = new Command();
  program
    .name('cordis')
    .description('Cordis CLI - Controle Headless de Projeção')
    .option('-j, --json', 'Retorna a saída formatada em JSON estruturado')
    .option('--url <daemonUrl>', 'URL do daemon Cordis (padrão: porta ativa do runtime)')
    .exitOverride()
    .configureOutput({
      outputError: () => {
        // Erros são formatados exclusivamente por exitWithCliError (suportando --json).
      },
    });

  registerProjectionCommands(program);
  registerContentCommands(program);
  registerSettingsCommands(program);
  registerSystemCommands(program);
  registerAutomationCommands(program);
  registerLogsCommand(program);

  return program;
}

/**
 * Executa a interface de linha de comando (CLI) do Cordis com os argumentos fornecidos.
 *
 * @param rawArgs - Argumentos de linha de comando (ex.: `Bun.argv.slice(2)`).
 */
export async function runCli(rawArgs: string[]): Promise<void> {
  const fallbackContext = resolveFallbackContext(rawArgs);
  const program = buildCliProgram();
  const wantsHelp = rawArgs.some(token => HELP_FLAGS.has(token));

  if (!hasCommandPositional(rawArgs) && (wantsHelp || rawArgs.length === 0)) {
    await verifyCliReady(fallbackContext);
    program.outputHelp();
    process.exit(0);
  }

  try {
    await program.parseAsync(rawArgs, { from: 'user' });
    process.exit(0);
  } catch (error: unknown) {
    if (error instanceof CommanderError) {
      if (error.exitCode === 0) process.exit(0);
      const code = error.code === 'commander.unknownCommand' ? 'UNKNOWN_COMMAND' : 'INVALID_ARGUMENT';
      exitWithCliError(fallbackContext, code, cleanCommanderMessage(error.message));
    }
    const message = error instanceof Error ? error.message : 'Erro inesperado na execução da CLI.';
    exitWithCliError(fallbackContext, 'CLI_ERROR', message);
  }
}

const CLI_DISPATCH_FLAG = '--cli';

/**
 * Intercepta o modo `--cli` quando o binário único do daemon é invocado pelo shim da CLI.
 *
 * @param argv - Argumentos após o executável (`Bun.argv.slice(2)`).
 */
export async function runCliIfRequested(argv: string[]): Promise<void> {
  const [firstArg, ...restArgs] = argv;
  if (firstArg !== CLI_DISPATCH_FLAG) return;
  await runCli(restArgs);
  process.exit(0);
}

if (import.meta.main) {
  await runCli(Bun.argv.slice(2));
}
