/**
 * @module slices/navigation/daemon/routes/display-router
 * @description Roteador REST para configurações de Broadcast, Projetor, Tema Global e fontes do sistema (`/api/navigation/*`).
 */

import { jsonResponse } from '../../../../apps/daemon/src/api/context';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';
import { listSystemFonts } from '../system-fonts';

type DisplayApiHandler = (request: Request, context: ApiContext) => Promise<Response>;

const REFRESH_QUERY_TRUE = 'true' as const;

const DISPLAY_API_ROUTES: Record<string, DisplayApiHandler> = {
  'GET /api/navigation/broadcast-settings': async (_request, context) => {
    const settings = context.displayRepo.getBroadcastSettings();
    return jsonResponse({ ok: true, data: settings });
  },
  'POST /api/navigation/broadcast-settings': async (request, context) => {
    try {
      const body = await request.json();
      const saved = context.displayRepo.saveBroadcastSettings(body);
      return jsonResponse({ ok: true, data: saved });
    } catch {
      return jsonResponse({ ok: false, error: 'Payload inválido.' }, 400);
    }
  },
  'GET /api/navigation/projector-settings': async (_request, context) => {
    return jsonResponse({ ok: true, data: context.displayRepo.getProjectorConfig() });
  },
  'POST /api/navigation/projector-settings': async (request, context) => {
    try {
      const body = await request.json();
      const saved = context.displayRepo.saveProjectorConfig(body);
      return jsonResponse({ ok: true, data: saved });
    } catch {
      return jsonResponse({ ok: false, error: 'Configuração de projetor inválida.' }, 400);
    }
  },
  'GET /api/navigation/theme-settings': async (_request, context) => {
    return jsonResponse({ ok: true, data: context.displayRepo.getGlobalTheme() });
  },
  'GET /api/navigation/fonts': async request => {
    const requestUrl = new URL(request.url);
    const forceRefresh = requestUrl.searchParams.get('refresh') === REFRESH_QUERY_TRUE;
    return jsonResponse({ ok: true, data: { fonts: listSystemFonts(forceRefresh) } });
  },
  'POST /api/navigation/theme-settings': async (request, context) => {
    try {
      const body = await request.json();
      const saved = context.displayRepo.saveGlobalTheme(body);
      return jsonResponse({ ok: true, data: saved });
    } catch {
      return jsonResponse({ ok: false, error: 'Configuração de tema global inválida.' }, 400);
    }
  },
};

/**
 * Processa requisições HTTP direcionadas a `/api/navigation/*`.
 * Páginas de display (`/broadcast`, `/stage`, `/remote/*`) são servidas por `handleStaticAssets`.
 *
 * @param request - A requisição HTTP de entrada.
 * @param targetUrl - O objeto URL da requisição.
 * @param context - O contexto da API com repositórios injetados.
 * @returns Uma resposta HTTP ou nulo se nenhuma rota corresponder.
 */
export async function handleDisplayRoutes(
  request: Request,
  targetUrl: URL,
  context: ApiContext,
): Promise<Response | null> {
  const pathname = targetUrl.pathname;

  if (!pathname.startsWith('/api/navigation')) {
    return null;
  }

  const handler = DISPLAY_API_ROUTES[`${request.method} ${pathname}`];
  if (handler) {
    return handler(request, context);
  }
  return jsonResponse({ ok: false, error: 'Rota de navegação não encontrada' }, 404);
}
