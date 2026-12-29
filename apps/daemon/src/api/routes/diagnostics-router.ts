/**
 * @module cordis/daemon/api/routes/diagnostics-router
 * @description Rotas loopback para receber erros críticos da UI e consultar o log unificado JSONL.
 */

import { readJsonlLogs, writeJsonlLog, type LogLevel, type LogSource } from '../../file-log-writer';
import type { Server } from 'bun';
import type { WebSocketData } from '../../ws/ws-handler';
import { isLoopbackRequest } from '../cli-access-guard';
import { jsonResponse, type ApiContext } from '../context';

const VALID_SOURCES = new Set<string>(['daemon', 'desktop', 'ui']);
const VALID_LEVELS = new Set<string>(['info', 'warn', 'error']);

function parseClientLogPayload(
  raw: unknown,
): { level: LogLevel; module: string; message: string; data?: Record<string, unknown> } | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  const moduleName = typeof candidate.module === 'string' ? candidate.module.trim() : '';
  const message = typeof candidate.message === 'string' ? candidate.message.trim() : '';
  if (!moduleName || moduleName.length > 80 || !message || message.length > 2000) return null;
  const rawLevel = typeof candidate.level === 'string' ? candidate.level : 'error';
  const level: LogLevel = VALID_LEVELS.has(rawLevel) ? (rawLevel as LogLevel) : 'error';
  const data =
    candidate.data && typeof candidate.data === 'object' && !Array.isArray(candidate.data)
      ? (candidate.data as Record<string, unknown>)
      : undefined;
  return { level, module: moduleName, message, data };
}

const DIAGNOSTICS_PATHS = {
  clientLog: '/api/diagnostics/client-log',
  logs: '/api/diagnostics/logs',
} as const;

const HTTP_POST = 'POST' as const;
const HTTP_GET = 'GET' as const;

/**
 * Trata rotas `/api/diagnostics/*` exclusivamente em conexões loopback.
 *
 * @param request - Requisição HTTP recebida.
 * @param targetUrl - URL já parseada da requisição.
 * @param _context - Contexto compartilhado da API (não utilizado nesta rota).
 * @param serverInstance - Instância opcional do servidor Bun para checar loopback.
 * @returns Resposta HTTP ou `null` quando a rota não pertence a diagnósticos.
 */
export async function handleDiagnosticsRoutes(
  request: Request,
  targetUrl: URL,
  _context: ApiContext,
  serverInstance?: Server<WebSocketData>,
): Promise<Response | null> {
  const { pathname } = targetUrl;
  if (!pathname.startsWith('/api/diagnostics')) return null;
  if (serverInstance && !isLoopbackRequest(request, serverInstance)) {
    return jsonResponse({ ok: false, error: 'Acesso permitido apenas em loopback.' }, 403);
  }

  if (request.method === HTTP_POST && pathname === DIAGNOSTICS_PATHS.clientLog) {
    const raw = await request.json().catch(() => null);
    const parsed = parseClientLogPayload(raw);
    if (!parsed) {
      return jsonResponse({ ok: false, error: 'Payload de log inválido.' }, 400);
    }
    writeJsonlLog({
      level: parsed.level,
      source: 'ui',
      module: parsed.module,
      msg: parsed.message,
      data: parsed.data,
    });
    return jsonResponse({ ok: true });
  }

  if (request.method === HTTP_GET && pathname === DIAGNOSTICS_PATHS.logs) {
    const rawTail = Number.parseInt(targetUrl.searchParams.get('tail') ?? '100', 10);
    const rawSource = targetUrl.searchParams.get('source') ?? '';
    const rawLevel = targetUrl.searchParams.get('level') ?? '';
    const logs = readJsonlLogs({
      tail: Number.isFinite(rawTail) ? rawTail : 100,
      source: VALID_SOURCES.has(rawSource) ? (rawSource as LogSource) : undefined,
      level: VALID_LEVELS.has(rawLevel) ? (rawLevel as LogLevel) : undefined,
    });
    return jsonResponse({ ok: true, data: logs });
  }

  return null;
}
