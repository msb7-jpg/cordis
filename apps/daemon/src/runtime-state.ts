/**
 * @module cordis/daemon/runtime-state
 * @description Persistência atômica de `<dataDir>/runtime.json` para descoberta de porta pelo CLI e limpeza de órfãos.
 */

import { existsSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** Informações do processo ativo do daemon salvas em `runtime.json`. */
interface DaemonRuntimeInfo {
  pid: number;
  port: number;
  startedAt: string;
  fallbackFromPort?: number;
}

/**
 * Grava atomicamente `<dataDir>/runtime.json` ao subir o servidor HTTP do daemon.
 *
 * @param dataDir - Diretório de dados ativo do daemon.
 * @param info - Metadados do processo e porta selecionada.
 */
function writeRuntimeState(dataDir: string, info: DaemonRuntimeInfo): void {
  try {
    const targetPath = join(dataDir, 'runtime.json');
    const tempPath = `${targetPath}.tmp`;
    writeFileSync(tempPath, JSON.stringify(info, null, 2), 'utf-8');
    renameSync(tempPath, targetPath);
  } catch {
    // melhor esforço
  }
}

/**
 * Remove `<dataDir>/runtime.json` no encerramento limpo do daemon.
 *
 * @param dataDir - Diretório de dados ativo do daemon.
 */
function clearRuntimeState(dataDir: string): void {
  try {
    const targetPath = join(dataDir, 'runtime.json');
    if (existsSync(targetPath)) {
      unlinkSync(targetPath);
    }
  } catch {
    // ignora erro no shutdown
  }
}

/**
 * Resolve a URL local do daemon lendo `runtime.json` quando `--url` não for informado.
 *
 * @param dataDir - Diretório de dados opcional.
 * @returns URL base HTTP local do daemon.
 */
export function readRuntimeBaseUrl(dataDir?: string): string {
  const root = dataDir || process.env.CORDIS_DATA_DIR || join(process.cwd(), 'data');
  const runtimePath = join(root, 'runtime.json');
  if (!existsSync(runtimePath)) return 'http://localhost:4040';
  try {
    const parsed = JSON.parse(readFileSync(runtimePath, 'utf-8')) as Partial<DaemonRuntimeInfo>;
    if (typeof parsed.port === 'number' && parsed.port > 0) {
      return `http://127.0.0.1:${parsed.port}`;
    }
  } catch {
    // fallback para porta padrão
  }
  return 'http://localhost:4040';
}

/**
 * Persiste o estado de runtime atual e agenda limpeza automática ao encerrar o processo.
 *
 * @param dataDir - Diretório de dados ativo do daemon.
 * @param port - Porta HTTP efetivamente aberta pelo servidor.
 */
export function bindRuntimeState(dataDir: string, port: number): void {
  const fallbackFromPort = process.env.CORDIS_FALLBACK_FROM_PORT
    ? Number.parseInt(process.env.CORDIS_FALLBACK_FROM_PORT, 10)
    : undefined;
  writeRuntimeState(dataDir, {
    pid: process.pid,
    port,
    startedAt: new Date().toISOString(),
    ...(fallbackFromPort ? { fallbackFromPort } : {}),
  });
  process.on('exit', () => clearRuntimeState(dataDir));
}
