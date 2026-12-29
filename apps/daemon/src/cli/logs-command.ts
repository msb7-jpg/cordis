/**
 * @module cordis/daemon/cli/logs-command
 * @description Subcomando `cordis logs` lendo diretamente do arquivo rotativo JSONL (funciona mesmo se o daemon estiver parado).
 */

import { readJsonlLogs, resolveLogFilePath, type LogLevel, type LogSource } from '../file-log-writer';
import type { CliCommandHandler } from './client';

const VALID_SOURCES = new Set<string>(['daemon', 'desktop', 'ui']);
const VALID_LEVELS = new Set<string>(['info', 'warn', 'error']);

function readFlagValue(args: string[], flag: string): string | undefined {
  const index = args.indexOf(flag);
  if (index < 0) return undefined;
  return args[index + 1];
}

/**
 * Manipulador do comando `cordis logs [--tail 100] [--source daemon|desktop|ui] [--level info|warn|error] [--json]`.
 *
 * @param context - Contexto da invocação CLI.
 * @returns `true` quando o comando foi tratado.
 */
export const handleLogsCommand: CliCommandHandler = async context => {
  const rawArgs = context.positionals.slice(1);
  const rawTail = readFlagValue(rawArgs, '--tail');
  const rawSource = readFlagValue(rawArgs, '--source') ?? '';
  const rawLevel = readFlagValue(rawArgs, '--level') ?? '';
  const tail = rawTail ? Number.parseInt(rawTail, 10) : 100;

  const entries = readJsonlLogs({
    tail: Number.isFinite(tail) ? tail : 100,
    source: VALID_SOURCES.has(rawSource) ? (rawSource as LogSource) : undefined,
    level: VALID_LEVELS.has(rawLevel) ? (rawLevel as LogLevel) : undefined,
  });

  if (context.isJson) {
    console.log(JSON.stringify({ ok: true, file: resolveLogFilePath(), data: entries }));
    return true;
  }

  if (entries.length === 0) {
    console.log(`Nenhum registro encontrado em ${resolveLogFilePath()}`);
    return true;
  }

  for (const entry of entries) {
    console.log(`[${entry.ts}] [${entry.source}/${entry.level}] ${entry.module}: ${entry.msg}`);
  }
  return true;
};
