/**
 * @module cordis/daemon/api/router
 * @description Despachante HTTP central do daemon, gerenciando CORS, WebSocket upgrade e delegação de rotas.
 */

import { handleAutomationRoutes } from '@slices/automation';
import { handleBibleRoutes } from '@slices/bible/daemon/routes/bible-router';
import { handleHolyricsImportRoutes } from '@slices/holyrics-import';
import { handleKeymapRoutes } from '@slices/keymap';
import { handleLiturgyRoutes } from '@slices/liturgy/daemon/routes/liturgy-router';
import { handleMediaRoutes } from '@slices/media';
import { handleDisplayRoutes, handleSettingsRoutes } from '@slices/navigation';
import { handlePptxRoutes } from '@slices/pptx';
import { handleRemoteRoutes } from '@slices/remote';
import { handleShaderStudioRoutes } from '@slices/shader-studio';
import { handleSongsRoute } from '@slices/songs/daemon/routes/songs-router';
import { handleVagalumeRoute } from '@slices/songs/daemon/routes/vagalume-router';
import { handleStageRoutes } from '@slices/stage';
import { handleTrashRoutes } from '@slices/trash';
import type { Server } from 'bun';
import type { WebSocketData } from '../ws/ws-handler';
import { isLoopbackRequest } from './cli-access-guard';
import type { ApiContext } from './context';
import { CORS_HEADERS, jsonResponse } from './context';
import { handleCliRoutes } from './routes/cli-router';
import { handleDiagnosticsRoutes } from './routes/diagnostics-router';
import { handleFsmRoutes } from './routes/fsm-router';
import { handleStatusRoute } from './routes/status-router';
import { handleStaticAssets } from './static-server';

const HttpMethod = {
  OPTIONS: 'OPTIONS',
} as const;

const CoreRoutes = {
  WS: '/ws',
  STATUS: '/api/status',
} as const;

type SliceRouteHandler = (
  request: Request,
  targetUrl: URL,
  context: ApiContext,
  serverInstance?: Server<WebSocketData>,
) => Promise<Response | null> | Response | null;

const VALID_WS_CLIENT_TYPES: ReadonlySet<string> = new Set(['operator', 'projector', 'stage', 'broadcast']);

const SLICE_ROUTE_HANDLERS: readonly SliceRouteHandler[] = [
  handleCliRoutes,
  handleDiagnosticsRoutes,
  handleFsmRoutes,
  handleDisplayRoutes,
  handleSettingsRoutes,
  handleStageRoutes,
  handleRemoteRoutes,
  handlePptxRoutes,
  handleSongsRoute,
  handleVagalumeRoute,
  (request, targetUrl, context) => handleBibleRoutes(targetUrl, context, request),
  handleLiturgyRoutes,
  handleAutomationRoutes,
  handleHolyricsImportRoutes,
  handleKeymapRoutes,
  handleTrashRoutes,
  handleShaderStudioRoutes,
  handleMediaRoutes,
];

/**
 * Cria a interface do roteador da API com injeção de dependências do contexto.
 *
 * @param context - Instâncias de serviços e repositórios injetados.
 * @returns Objeto com o método `handle` responsável por despachar requisições.
 */
export function createApiRouter(context: ApiContext) {
  return {
    /**
     * Processa a requisição HTTP e retorna a resposta adequada.
     *
     * @param request - Requisição HTTP recebida pelo servidor Bun.
     * @param serverInstance - Instância ativa do Bun.serve para upgrades e métricas.
     * @returns Resposta HTTP ou undefined caso o upgrade WebSocket tenha sido realizado.
     */
    async handle(request: Request, serverInstance: Server<WebSocketData>): Promise<Response | undefined> {
      const targetUrl = new URL(request.url);

      if (request.method === HttpMethod.OPTIONS) {
        return new Response(null, { headers: CORS_HEADERS });
      }

      if (targetUrl.pathname === CoreRoutes.WS) {
        const rawClientType = targetUrl.searchParams.get('type') || 'operator';
        const clientCategory = (
          VALID_WS_CLIENT_TYPES.has(rawClientType) ? rawClientType : 'projector'
        ) as WebSocketData['clientType'];
        const upgraded = serverInstance.upgrade(request, {
          data: {
            id: crypto.randomUUID(),
            clientType: clientCategory,
            isLoopback: isLoopbackRequest(request, serverInstance),
          },
        });
        if (upgraded) return undefined;
      }

      if (targetUrl.pathname === CoreRoutes.STATUS) {
        return handleStatusRoute(context, serverInstance);
      }

      for (const routeHandler of SLICE_ROUTE_HANDLERS) {
        const response = await routeHandler(request, targetUrl, context, serverInstance);
        if (response) return response;
      }

      const staticResponse = handleStaticAssets(request, targetUrl, context);
      if (staticResponse) return staticResponse;

      if (targetUrl.pathname.startsWith('/api/')) {
        return jsonResponse({ ok: false, error: `Rota não encontrada: ${targetUrl.pathname}` }, 404);
      }
      return new Response('Cordis Daemon Active', { status: 200, headers: CORS_HEADERS });
    },
  };
}
