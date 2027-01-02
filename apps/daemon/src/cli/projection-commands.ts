/**
 * @module cordis/daemon/cli/projection-commands
 * @description Registro Commander de comandos de navegação de slides, controle de saída de projeção e telemetria.
 */

import type { Command } from 'commander';
import type { CliContext } from './client';
import { dispatchFsm, exitWithCliError, parseStrictNonNegativeInt, requestApi, resolveCliContext } from './client';

async function handleGotoSlide(context: CliContext, rawIndex: string): Promise<void> {
  const targetIndex = parseStrictNonNegativeInt(rawIndex);
  if (targetIndex === null) {
    exitWithCliError(context, 'INVALID_ARGUMENT', 'Informe um índice numérico inteiro >= 0. Ex: cordis goto 2');
  }
  await dispatchFsm(context, { type: 'NAV_GOTO', slideIndex: targetIndex });
}

async function handleStatus(context: CliContext): Promise<void> {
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
    return;
  }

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

function registerNavActions(target: Command): void {
  target
    .command('next')
    .description('Avança para o próximo slide')
    .action(async (_opts, cmd: Command) => {
      await dispatchFsm(resolveCliContext(cmd), { type: 'NAV_NEXT' });
    });

  target
    .command('prev')
    .description('Retorna ao slide anterior')
    .action(async (_opts, cmd: Command) => {
      await dispatchFsm(resolveCliContext(cmd), { type: 'NAV_PREV' });
    });

  target
    .command('goto <indice>')
    .description('Salta para o slide de índice informado')
    .action(async (rawIndex: string, _opts, cmd: Command) => {
      await handleGotoSlide(resolveCliContext(cmd), rawIndex);
    });

  target
    .command('clear')
    .description('Limpa o telão (retorna a tela vazia)')
    .action(async (_opts, cmd: Command) => {
      await dispatchFsm(resolveCliContext(cmd), { type: 'CLEAR_SCREEN' });
    });
}

function registerOutputActions(target: Command): void {
  target
    .command('blackout')
    .description('Alterna modo Blackout (tela preta instantânea)')
    .action(async (_opts, cmd: Command) => {
      await dispatchFsm(resolveCliContext(cmd), { type: 'TOGGLE_OUTPUT_CONTROL', target: 'blackout' });
    });

  target
    .command('clear-text')
    .description('Alterna ocultar texto (mantém vídeo de fundo)')
    .action(async (_opts, cmd: Command) => {
      await dispatchFsm(resolveCliContext(cmd), { type: 'TOGGLE_OUTPUT_CONTROL', target: 'clearText' });
    });

  target
    .command('clear-bg')
    .description('Alterna ocultar vídeo (mantém texto legível)')
    .action(async (_opts, cmd: Command) => {
      await dispatchFsm(resolveCliContext(cmd), { type: 'TOGGLE_OUTPUT_CONTROL', target: 'clearBg' });
    });

  target
    .command('freeze')
    .description('Alterna congelamento do quadro da projeção')
    .action(async (_opts, cmd: Command) => {
      await dispatchFsm(resolveCliContext(cmd), { type: 'TOGGLE_OUTPUT_CONTROL', target: 'freeze' });
    });
}

/**
 * Registra atalhos diretos de Stream Deck, `nav`, `output` e `status` no programa Commander.
 *
 * @param program - Instância raiz do Commander.
 */
export function registerProjectionCommands(program: Command): void {
  registerNavActions(program);
  registerOutputActions(program);

  program
    .command('status')
    .description('Consulta a telemetria do daemon e telão')
    .action(async (_opts, cmd: Command) => {
      await handleStatus(resolveCliContext(cmd));
    });

  const navGroup = program.command('nav').description('Navegação de slides da projeção');
  registerNavActions(navGroup);

  const outputGroup = program.command('output').description('Controles imediatos de saída do telão');
  registerOutputActions(outputGroup);
  outputGroup
    .command('clear')
    .description('Desativa todos os controles de saída ativos')
    .action(async (_opts, cmd: Command) => {
      await dispatchFsm(resolveCliContext(cmd), { type: 'CLEAR_OUTPUT_CONTROL' });
    });
}
