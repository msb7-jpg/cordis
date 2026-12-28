/**
 * @module slices/navigation/daemon/routes/display-router
 * @description Roteador REST para os renderizadores de Broadcast, Stage e Remote.
 *
 * ## Responsabilidades:
 * - Servir o HTML base para o overlay de broadcast (`/broadcast`).
 * - Servir o HTML base para o monitor de palco (`/stage`).
 * - Servir o HTML base para o púlpito do pregador (`/remote/preacher`).
 */

import { jsonResponse } from '../../../../apps/daemon/src/api/context';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';
import { listSystemFonts } from '../system-fonts';

type DisplayApiHandler = (request: Request, context: ApiContext) => Promise<Response>;

const serveStaticHtml = (title: string): Response => {
  return new Response(
    `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>${title}</title>
        <style>
          body { margin: 0; background-color: transparent; }
        </style>
      </head>
      <body>
        <div id="root"></div>
        <script type="module" src="/src/main.tsx"></script>
      </body>
    </html>
  `,
    {
      headers: { 'Content-Type': 'text/html' },
    },
  );
};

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

const STATIC_DISPLAY_PAGES: Record<string, string> = {
  '/broadcast': 'Cordis Broadcast',
  '/stage': 'Cordis Stage Monitor',
  '/remote/preacher': 'Cordis Preacher Remote',
};

/**
 * Processa requisições HTTP para os renderizadores de display.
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

  if (pathname.startsWith('/api/navigation')) {
    const handler = DISPLAY_API_ROUTES[`${request.method} ${pathname}`];
    if (handler) {
      return handler(request, context);
    }
    return jsonResponse({ ok: false, error: 'Rota de navegação não encontrada' }, 404);
  }

  const pageTitle = STATIC_DISPLAY_PAGES[pathname];
  if (pageTitle) {
    return serveStaticHtml(pageTitle);
  }

  return null;
}
