/**
 * @module slices/remote/daemon/routes/remote-router
 * @description Roteador REST para pareamento via QR Code e despacho autenticado de comandos móveis (`/api/remote/*`).
 */

import type { Server } from 'bun';
import { requireLoopbackAccess } from '../../../../apps/daemon/src/api/cli-access-guard';
import { jsonResponse } from '../../../../apps/daemon/src/api/context';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';
import type { ActionCommand } from '@cordis/core';
import type { RemoteAuthManager } from '../remote-auth';

const HTTP_METHOD = {
  GET: 'GET',
  POST: 'POST',
  PUT: 'PUT',
} as const;

const REMOTE_ROUTE = {
  INFO: '/api/remote/info',
  ROTATE: '/api/remote/rotate',
  VERIFY: '/api/remote/verify',
  CONFIG: '/api/remote/config',
  DISPATCH: '/api/remote/dispatch',
} as const;

type RemoteRouteHandler = (
  request: Request,
  targetUrl: URL,
  remoteAuth: RemoteAuthManager,
  context: ApiContext,
) => Response | Promise<Response>;

const REMOTE_ROUTE_HANDLERS: ReadonlyMap<string, RemoteRouteHandler> = new Map<string, RemoteRouteHandler>([
  [
    `${HTTP_METHOD.GET}:${REMOTE_ROUTE.INFO}`,
    (_request, _targetUrl, remoteAuth) => jsonResponse({ ok: true, data: remoteAuth.getPairingInfo() }),
  ],
  [
    `${HTTP_METHOD.POST}:${REMOTE_ROUTE.ROTATE}`,
    (_request, _targetUrl, remoteAuth) => jsonResponse({ ok: true, data: remoteAuth.rotateTokens() }),
  ],
  [
    `${HTTP_METHOD.GET}:${REMOTE_ROUTE.VERIFY}`,
    (_request, targetUrl, remoteAuth) => {
      const result = remoteAuth.verifyToken(targetUrl.searchParams.get('token'));
      return jsonResponse(
        result.valid ? { ok: true, data: result } : { ok: false, error: result.reason, data: result },
        result.valid ? 200 : 403,
      );
    },
  ],
  [
    `${HTTP_METHOD.GET}:${REMOTE_ROUTE.CONFIG}`,
    (_request, _targetUrl, remoteAuth) => jsonResponse({ ok: true, data: remoteAuth.getConfig() }),
  ],
  [
    `${HTTP_METHOD.PUT}:${REMOTE_ROUTE.CONFIG}`,
    (request, _targetUrl, remoteAuth) => handleUpdateRemoteConfig(request, remoteAuth),
  ],
  [
    `${HTTP_METHOD.POST}:${REMOTE_ROUTE.CONFIG}`,
    (request, _targetUrl, remoteAuth) => handleUpdateRemoteConfig(request, remoteAuth),
  ],
  [
    `${HTTP_METHOD.POST}:${REMOTE_ROUTE.DISPATCH}`,
    (request, _targetUrl, remoteAuth, context) => handleRemoteDispatch(request, remoteAuth, context),
  ],
]);

const ADMIN_ROUTES: ReadonlySet<string> = new Set([REMOTE_ROUTE.INFO, REMOTE_ROUTE.ROTATE, REMOTE_ROUTE.CONFIG]);

/**
 * Processa requisições HTTP para a fatia Remote (`/api/remote/*`).
 *
 * @param request - Requisição HTTP recebida.
 * @param targetUrl - Objeto URL com caminho e query params.
 * @param context - Contexto global de dependências do daemon.
 * @param serverInstance - Instância opcional do servidor Bun para validação de loopback.
 * @returns Resposta HTTP ou null se a rota não corresponder.
 */
export async function handleRemoteRoutes(
  request: Request,
  targetUrl: URL,
  context: ApiContext,
  serverInstance?: Server<unknown>,
): Promise<Response | null> {
  const pathname = targetUrl.pathname;

  if (!pathname.startsWith('/api/remote')) {
    return null;
  }

  if (ADMIN_ROUTES.has(pathname)) {
    const denied = requireLoopbackAccess(request, serverInstance);
    if (denied) return denied;
  }

  const remoteAuth = context.remoteAuth;
  if (!remoteAuth) {
    return jsonResponse({ ok: false, error: 'RemoteAuthManager não inicializado' }, 500);
  }

  const handler = REMOTE_ROUTE_HANDLERS.get(`${request.method}:${pathname}`);
  return handler ? handler(request, targetUrl, remoteAuth, context) : null;
}

async function handleUpdateRemoteConfig(request: Request, remoteAuth: RemoteAuthManager): Promise<Response> {
  try {
    const body = (await request.json()) as {
      enabled?: boolean;
      autoStart?: boolean;
      selectedHost?: string;
    };
    const updated = remoteAuth.updateConfig(body);
    return jsonResponse({ ok: true, data: updated });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: error instanceof Error ? error.message : 'Configuração inválida' }, 400);
  }
}

async function handleRemoteDispatch(
  request: Request,
  remoteAuth: RemoteAuthManager,
  context: ApiContext,
): Promise<Response> {
  try {
    const body = (await request.json()) as {
      token?: string;
      command?: ActionCommand;
    };

    if (!body.command || !body.command.type) {
      return jsonResponse({ ok: false, error: 'Comando ausente ou inválido' }, 400);
    }

    const authResult = remoteAuth.authorizeCommand(body.token, body.command);
    if (!authResult.authorized) {
      return jsonResponse({ ok: false, error: authResult.reason || 'Acesso negado' }, 403);
    }

    const nextState = context.fsm.dispatch(body.command);
    return jsonResponse({ ok: true, role: authResult.role, data: nextState });
  } catch (error: unknown) {
    return jsonResponse(
      { ok: false, error: error instanceof Error ? error.message : 'Falha ao processar comando remoto' },
      400,
    );
  }
}
