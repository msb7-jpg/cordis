#!/usr/bin/env bun
/**
 * @module cordis/daemon/cli
 * @description Interface de linha de comando (CLI) headless para controle total e automação do Cordis (RF-30).
 *
 * ## Responsabilidades:
 * - Operação pura via terminal para integração nativa com Stream Deck, scripts de shell e Bitfocus Companion.
 * - Despacho de comandos de projeção, controles de saída, consulta musical, versículos bíblicos e roteiro litúrgico.
 * - Suporte à saída formatada em JSON (`--json`) e parâmetros de rede (`--url`).
 */

import { parseArgs } from 'node:util';
import { AUTOMATION_COMMANDS } from './cli/automation-commands';
import type { CliCommandHandler, CliContext } from './cli/client';
import { exitWithCliError, printHelp, verifyCliReady } from './cli/client';
import { CONTENT_COMMANDS } from './cli/content-commands';
import { handleLogsCommand } from './cli/logs-command';
import { PROJECTION_COMMANDS } from './cli/projection-commands';
import { SETTINGS_COMMANDS } from './cli/settings-commands';
import { SYSTEM_COMMANDS } from './cli/system-commands';
import { readRuntimeBaseUrl } from './runtime-state';

const COMMAND_REGISTRY: Record<string, CliCommandHandler> = {
  ...PROJECTION_COMMANDS,
  ...CONTENT_COMMANDS,
  ...SETTINGS_COMMANDS,
  ...SYSTEM_COMMANDS,
  ...AUTOMATION_COMMANDS,
  logs: handleLogsCommand,
};

/**
 * Executa a interface de linha de comando (CLI) do Cordis com os argumentos fornecidos.
 *
 * @param rawArgs - Argumentos de linha de comando (ex.: `Bun.argv.slice(2)`).
 */
export async function runCli(rawArgs: string[]): Promise<void> {
  const hasJsonFlag = rawArgs.includes('--json') || rawArgs.includes('-j');

  let parsedArgs: ReturnType<typeof parseArgs>;
  try {
    parsedArgs = parseArgs({
      args: rawArgs,
      options: {
        help: { type: 'boolean', short: 'h' },
        json: { type: 'boolean', short: 'j' },
        url: { type: 'string' },
      },
      allowPositionals: true,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Argumentos inválidos.';
    if (hasJsonFlag) {
      process.stderr.write(`${JSON.stringify({ ok: false, code: 'INVALID_ARGUMENT', error: message })}\n`);
    } else {
      console.error(`\x1b[31m[Erro]\x1b[0m ${message}`);
    }
    process.exit(1);
  }

  const { values, positionals } = parsedArgs;
  const firstPositional = positionals[0];

  const context: CliContext = {
    baseUrl: typeof values.url === 'string' && values.url ? values.url : readRuntimeBaseUrl(),
    isJson: Boolean(values.json),
    positionals,
    primary: (firstPositional || '').toLowerCase(),
    secondary: (positionals[1] || '').toLowerCase(),
    tertiary: positionals[2] || '',
  };

  if (values.help || !firstPositional) {
    await verifyCliReady(context);
    printHelp();
    process.exit(0);
  }

  const handler = COMMAND_REGISTRY[context.primary];
  if (handler && (await handler(context))) {
    process.exit(0);
  }

  exitWithCliError(
    context,
    'UNKNOWN_COMMAND',
    `Comando desconhecido: "${[context.primary, context.secondary].filter(Boolean).join(' ')}". Digite "cordis --help" para ver a lista de comandos.`,
  );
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
