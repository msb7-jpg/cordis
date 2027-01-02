/**
 * @module cordis/daemon/cli/logs-command
 * @description Subcomando `cordis logs` lendo diretamente do arquivo rotativo JSONL (funciona mesmo se o daemon estiver parado).
 */

import type { Command } from 'commander';
import { readJsonlLogs, resolveLogFilePath, type LogLevel, type LogSource } from '../file-log-writer';
import { resolveCliContext } from './client';

const VALID_SOURCES = new Set<string>(['daemon', 'desktop', 'ui']);
const VALID_LEVELS = new Set<string>(['info', 'warn', 'error']);

interface LogsOptions {
  tail?: string;
  source?: string;
  level?: string;
}

/**
 * Registra o comando `cordis logs` no programa Commander.
 *
 * @param program - Instância raiz do Commander.
 */
export function registerLogsCommand(program: Command): void {
  program
    .command('logs')
    .description('Lê os logs recentes do arquivo rotativo JSONL')
    .option('--tail <linhas>', 'Quantidade máxima de registros finais', '100')
    .option('--source <origem>', 'Filtra por origem (daemon, desktop ou ui)')
    .option('--level <nivel>', 'Filtra por nível (info, warn ou error)')
    .action((options: LogsOptions, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const parsedTail = options.tail ? Number.parseInt(options.tail, 10) : 100;
      const rawSource = options.source ?? '';
      const rawLevel = options.level ?? '';

      const entries = readJsonlLogs({
        tail: Number.isFinite(parsedTail) ? parsedTail : 100,
        source: VALID_SOURCES.has(rawSource) ? (rawSource as LogSource) : undefined,
        level: VALID_LEVELS.has(rawLevel) ? (rawLevel as LogLevel) : undefined,
      });

      if (context.isJson) {
        console.log(JSON.stringify({ ok: true, file: resolveLogFilePath(), data: entries }));
        return;
      }

      if (entries.length === 0) {
        console.log(`Nenhum registro encontrado em ${resolveLogFilePath()}`);
        return;
      }

      for (const entry of entries) {
        console.log(`[${entry.ts}] [${entry.source}/${entry.level}] ${entry.module}: ${entry.msg}`);
      }
    });
}
