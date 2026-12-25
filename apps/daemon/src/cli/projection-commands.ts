/**
 * @module cordis/daemon/cli/projection-commands
 * @description Comandos CLI de navegação de slides, controle de saída de projeção e telemetria.
 */

import type { CliCommandHandler, CliContext } from './client';
import { dispatchFsm, exitWithCliError, parseStrictNonNegativeInt, requestApi } from './client';

async function handleGotoSlide(context: CliContext, rawIndex: string): Promise<boolean> {
  const targetIndex = parseStrictNonNegativeInt(rawIndex);
  if (targetIndex === null) {
    exitWithCliError(context, 'INVALID_ARGUMENT', 'Informe um índice numérico inteiro >= 0. Ex: cordis goto 2');
  }
  await dispatchFsm(context, { type: 'NAV_GOTO', slideIndex: targetIndex });
  return true;
}

const NAV_SUBCOMMANDS: Record<string, CliCommandHandler> = {
  next: async context => {
    await dispatchFsm(context, { type: 'NAV_NEXT' });
    return true;
  },
  prev: async context => {
    await dispatchFsm(context, { type: 'NAV_PREV' });
    return true;
  },
  clear: async context => {
    await dispatchFsm(context, { type: 'CLEAR_SCREEN' });
    return true;
  },
  goto: context => handleGotoSlide(context, context.tertiary),
};

const OUTPUT_SUBCOMMANDS: Record<string, CliCommandHandler> = {
  blackout: async context => {
    await dispatchFsm(context, { type: 'TOGGLE_OUTPUT_CONTROL', target: 'blackout' });
    return true;
  },
  'clear-text': async context => {
    await dispatchFsm(context, { type: 'TOGGLE_OUTPUT_CONTROL', target: 'clearText' });
    return true;
  },
  'clear-bg': async context => {
    await dispatchFsm(context, { type: 'TOGGLE_OUTPUT_CONTROL', target: 'clearBg' });
    return true;
  },
  freeze: async context => {
    await dispatchFsm(context, { type: 'TOGGLE_OUTPUT_CONTROL', target: 'freeze' });
    return true;
  },
  clear: async context => {
    await dispatchFsm(context, { type: 'CLEAR_OUTPUT_CONTROL' });
    return true;
  },
};

/**
 * Consulta e exibe telemetria atual do daemon e da projeção.
 *
 * @param context - Contexto de execução do CLI.
 * @returns Sempre verdadeiro após exibir a telemetria.
 */
async function handleStatus(context: CliContext): Promise<boolean> {
  const result = await requestApi<{
    ok: boolean;
    state: { mode: string; outputControl: Record<string, boolean> };
    clients: number;
    clientCounts?: { operator: number; projector: number; stage: number; broadcast: number };
    songsCount: number;
    cli?: { enabled: boolean };
  }>(context, '/api/status');

  if (context.isJson) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    const cliLabel = result.cli?.enabled ? '\x1b[32mAtiva\x1b[0m' : '\x1b[33mDesativada\x1b[0m';
    console.log('\n\x1b[1m--- TELEMETRIA DO CORDIS ---\x1b[0m');
    console.log(`Modo Master:       \x1b[36m${result.state.mode}\x1b[0m`);
    console.log(`CLI Opt-In:        ${cliLabel}`);
    console.log(`Clientes WS:       \x1b[32m${result.clients}\x1b[0m`);
    if (result.clientCounts) {
      console.log(
        `  Operador: ${result.clientCounts.operator} | Telão: ${result.clientCounts.projector} | Palco: ${result.clientCounts.stage}`,
      );
    }
    console.log(`Acervo de Hinos:   \x1b[33m${result.songsCount}\x1b[0m`);
    console.log(`Saída Blackout:    ${result.state.outputControl.blackout ? '\x1b[31mATIVO\x1b[0m' : 'Inativo'}`);
    console.log(`Saída ClearText:   ${result.state.outputControl.clearText ? '\x1b[31mATIVO\x1b[0m' : 'Inativo'}`);
    console.log(`Saída Freeze:      ${result.state.outputControl.freeze ? '\x1b[31mATIVO\x1b[0m' : 'Inativo'}\n`);
  }

  return true;
}

/**
 * Mapa de comandos de projeção direta, navegação, controles de saída e status.
 */
export const PROJECTION_COMMANDS: Record<string, CliCommandHandler> = {
  next: NAV_SUBCOMMANDS.next!,
  prev: NAV_SUBCOMMANDS.prev!,
  clear: NAV_SUBCOMMANDS.clear!,
  goto: context => handleGotoSlide(context, context.secondary),
  blackout: OUTPUT_SUBCOMMANDS.blackout!,
  'clear-text': OUTPUT_SUBCOMMANDS['clear-text']!,
  'clear-bg': OUTPUT_SUBCOMMANDS['clear-bg']!,
  freeze: OUTPUT_SUBCOMMANDS.freeze!,
  status: handleStatus,
  nav: async context => {
    const handler = NAV_SUBCOMMANDS[context.secondary];
    return handler ? handler(context) : false;
  },
  output: async context => {
    const handler = OUTPUT_SUBCOMMANDS[context.secondary];
    return handler ? handler(context) : false;
  },
};
