/**
 * @module core/logger/file-log-writer
 * @description Gravador rotativo JSONL (`5 MB × 3`) unificado para daemon, desktop (Tauri/Rust) e erros da UI.
 */

import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Origem estruturada de uma entrada de log unificado. */
export type LogSource = 'daemon' | 'desktop' | 'ui';

/** Nível de severidade de uma entrada de log. */
export type LogLevel = 'info' | 'warn' | 'error';

/** Estrutura canônica de uma linha em `cordis.jsonl`. */
interface StructuredLogEntry {
  ts: string;
  level: LogLevel;
  source: LogSource;
  module: string;
  msg: string;
  data?: Record<string, unknown>;
}

const MAX_LOG_BYTES = 5 * 1024 * 1024;
const MAX_ROTATED_FILES = 3;

/**
 * Resolve o diretório de logs com base em `CORDIS_DATA_DIR` ou diretório de trabalho atual.
 *
 * @param baseDataDir - Diretório base de dados opcional.
 * @returns Caminho absoluto da pasta `logs`.
 */
function resolveLogsDir(baseDataDir?: string): string {
  const root = baseDataDir || process.env.CORDIS_DATA_DIR || join(process.cwd(), 'data');
  return join(root, 'logs');
}

/**
 * Resolve o caminho absoluto do arquivo de log ativo `cordis.jsonl`.
 *
 * @param baseDataDir - Diretório base de dados opcional.
 * @returns Caminho completo de `cordis.jsonl`.
 */
export function resolveLogFilePath(baseDataDir?: string): string {
  return join(resolveLogsDir(baseDataDir), 'cordis.jsonl');
}

function rotateLogFilesIfNeeded(logFile: string): void {
  if (!existsSync(logFile)) return;
  let size: number;
  try {
    size = statSync(logFile).size;
  } catch {
    return;
  }
  if (size < MAX_LOG_BYTES) return;

  for (let index = MAX_ROTATED_FILES - 1; index >= 1; index--) {
    const older = `${logFile}.${index}`;
    const newer = `${logFile}.${index + 1}`;
    if (existsSync(older)) {
      try {
        renameSync(older, newer);
      } catch {
        // ignora falha pontual de rotação
      }
    }
  }
  try {
    renameSync(logFile, `${logFile}.1`);
  } catch {
    // ignora falha pontual de rotação
  }
}

/**
 * Anexa uma entrada estruturada JSONL no arquivo rotativo `cordis.jsonl`.
 *
 * @param entry - Payload estruturado do log.
 * @param baseDataDir - Diretório base de dados opcional.
 */
export function writeJsonlLog(entry: Omit<StructuredLogEntry, 'ts'> & { ts?: string }, baseDataDir?: string): void {
  try {
    const logsDir = resolveLogsDir(baseDataDir);
    if (!existsSync(logsDir)) {
      mkdirSync(logsDir, { recursive: true });
    }
    const logFile = join(logsDir, 'cordis.jsonl');
    rotateLogFilesIfNeeded(logFile);
    const payload: StructuredLogEntry = {
      ts: entry.ts ?? new Date().toISOString(),
      level: entry.level,
      source: entry.source,
      module: entry.module,
      msg: entry.msg,
      ...(entry.data ? { data: entry.data } : {}),
    };
    appendFileSync(logFile, `${JSON.stringify(payload)}\n`, 'utf-8');
  } catch {
    // nunca derruba o daemon por falha de escrita de log
  }
}

/** Opções de filtragem para leitura do log JSONL rotativo. */
interface ReadLogsOptions {
  tail?: number;
  source?: LogSource;
  level?: LogLevel;
  baseDataDir?: string;
}

/**
 * Lê e filtra as últimas entradas do log JSONL rotativo em disco.
 *
 * @param options - Filtros e limite de leitura.
 * @returns Lista de entradas JSONL filtradas.
 */
export function readJsonlLogs(options: ReadLogsOptions = {}): StructuredLogEntry[] {
  const logFile = resolveLogFilePath(options.baseDataDir);
  if (!existsSync(logFile)) return [];
  const raw = readFileSync(logFile, 'utf-8');
  const entries: StructuredLogEntry[] = [];
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const parsed = JSON.parse(trimmed) as StructuredLogEntry;
      if (options.source && parsed.source !== options.source) continue;
      if (options.level && parsed.level !== options.level) continue;
      entries.push(parsed);
    } catch {
      // ignora linha corrompida
    }
  }
  const limit = Math.max(1, Math.min(options.tail ?? 100, 1000));
  return entries.slice(-limit);
}
