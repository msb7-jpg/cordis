/**
 * @module cordis/daemon/api/static-server
 * @description Servidor seguro de arquivos estáticos para UI principal, Remotes LAN e overlay de Broadcast em produção.
 */

import { existsSync, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import type { ApiContext } from './context';
import { CORS_HEADERS } from './context';

const HEAD_METHOD = 'HEAD' as const;
const ROOT_PATH = '/' as const;
const READ_METHODS: ReadonlySet<string> = new Set(['GET', HEAD_METHOD]);
const BROADCAST_PREFIX = '/broadcast' as const;
const BROADCAST_BASE = '/broadcast/' as const;
const API_PREFIX = '/api/' as const;
const WS_PATH = '/ws' as const;
const INDEX_HTML = 'index.html' as const;
const ASSETS_SEGMENT = '/assets/' as const;

function resolveContainedFile(rootDir: string, relativePath: string): string | null {
  const normalizedRoot = resolve(rootDir);
  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(relativePath);
  } catch {
    return null;
  }

  const sanitizedRelative = decodedPath.replace(/^[/\\]+/, '');
  const candidate = resolve(normalizedRoot, sanitizedRelative);
  if (candidate !== normalizedRoot && !candidate.startsWith(normalizedRoot + sep)) {
    return null;
  }
  return candidate;
}

function buildFileResponse(filePath: string, pathname: string, isHead: boolean): Response {
  const cacheControl = pathname.includes(ASSETS_SEGMENT)
    ? 'public, max-age=31536000, immutable'
    : 'no-cache, must-revalidate';
  const bunFile = Bun.file(filePath);
  const headers: Record<string, string> = {
    ...CORS_HEADERS,
    'Cache-Control': cacheControl,
  };
  if (bunFile.type) {
    headers['Content-Type'] = bunFile.type;
  }
  return new Response(isHead ? null : bunFile, { status: 200, headers });
}

function serveSpaFromDir(rootDir: string, relativePath: string, pathname: string, isHead: boolean): Response | null {
  const resolvedCandidate = resolveContainedFile(rootDir, relativePath);
  if (!resolvedCandidate) {
    return new Response('Forbidden', { status: 403, headers: CORS_HEADERS });
  }

  if (
    relativePath &&
    relativePath !== ROOT_PATH &&
    existsSync(resolvedCandidate) &&
    statSync(resolvedCandidate).isFile()
  ) {
    return buildFileResponse(resolvedCandidate, pathname, isHead);
  }

  if (extname(relativePath)) {
    return new Response('Not Found', { status: 404, headers: CORS_HEADERS });
  }

  const indexPath = join(resolve(rootDir), INDEX_HTML);
  if (!existsSync(indexPath)) {
    return null;
  }

  return buildFileResponse(indexPath, `/${INDEX_HTML}`, isHead);
}

/**
 * Serve bundles estáticos de `ui` e `broadcast` quando configurados em modo empacotado/produção.
 *
 * @param request - Requisição HTTP recebida pelo daemon.
 * @param targetUrl - URL analisada da requisição.
 * @param context - Contexto da API contendo os diretórios `uiDistDir` e `broadcastDistDir`.
 * @returns Resposta HTTP estática ou `null` caso não se aplique.
 */
export function handleStaticAssets(request: Request, targetUrl: URL, context: ApiContext): Response | null {
  if (!READ_METHODS.has(request.method)) {
    return null;
  }

  const { pathname } = targetUrl;
  if (pathname.startsWith(API_PREFIX) || pathname === WS_PATH) {
    return null;
  }

  const isHead = request.method === HEAD_METHOD;

  if (context.broadcastDistDir) {
    if (pathname === BROADCAST_PREFIX) {
      return new Response(null, {
        status: 302,
        headers: { ...CORS_HEADERS, Location: BROADCAST_BASE },
      });
    }
    if (pathname.startsWith(BROADCAST_BASE)) {
      const relativeBroadcastPath = pathname.slice(BROADCAST_BASE.length);
      return serveSpaFromDir(context.broadcastDistDir, relativeBroadcastPath, pathname, isHead);
    }
  }

  if (context.uiDistDir) {
    const relativeUiPath = pathname === ROOT_PATH ? '' : pathname.slice(1);
    return serveSpaFromDir(context.uiDistDir, relativeUiPath, pathname, isHead);
  }

  return null;
}
