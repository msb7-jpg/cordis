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
import { printHelp } from './cli/client';
import { CONTENT_COMMANDS } from './cli/content-commands';
import { PROJECTION_COMMANDS } from './cli/projection-commands';
import { SYSTEM_COMMANDS } from './cli/system-commands';

const { values, positionals } = parseArgs({
  args: Bun.argv.slice(2),
  options: {
    help: { type: 'boolean', short: 'h' },
    json: { type: 'boolean', short: 'j' },
    url: { type: 'string', default: 'http://localhost:4040' },
  },
  allowPositionals: true,
});

const firstPositional = positionals[0];
if (values.help || !firstPositional) {
  printHelp();
  process.exit(0);
}

const context: CliContext = {
  baseUrl: values.url || 'http://localhost:4040',
  isJson: Boolean(values.json),
  positionals,
  primary: firstPositional.toLowerCase(),
  secondary: (positionals[1] || '').toLowerCase(),
  tertiary: positionals[2] || '',
};

const COMMAND_REGISTRY: Record<string, CliCommandHandler> = {
  ...PROJECTION_COMMANDS,
  ...CONTENT_COMMANDS,
  ...SYSTEM_COMMANDS,
  ...AUTOMATION_COMMANDS,
};

const handler = COMMAND_REGISTRY[context.primary];
if (handler && (await handler(context))) {
  process.exit(0);
}

console.error(
  `\x1b[31mComando desconhecido:\x1b[0m "${context.primary} ${context.secondary}". Digite \x1b[1mcordis --help\x1b[0m para ver a lista de comandos.`,
);
process.exit(1);
