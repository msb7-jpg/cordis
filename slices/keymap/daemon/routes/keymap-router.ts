/**
 * @module slices/keymap/daemon/routes/keymap-router
 * @description Roteador REST modular para gerenciamento declarativo de atalhos de teclado (`/api/keymap/*`).
 *
 * ## Responsabilidades:
 * - GET `/api/keymap`: Retorna a lista ativa de atalhos e metadados.
 * - PUT `/api/keymap`: Atualiza e valida a configuração declarativa de atalhos.
 * - POST `/api/keymap/reset`: Restaura os atalhos padrão de fábrica.
 */

import { jsonResponse } from '../../../../apps/daemon/src/api/context';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';
import { buildKeymapJsonSchema, KeymapConfigSchema } from '../../contracts/keymap-contracts';

const HTTP_METHOD = {
  GET: 'GET',
  PUT: 'PUT',
  POST: 'POST',
} as const;

const KEYMAP_ROUTE = {
  ROOT: '/api/keymap',
  RESET: '/api/keymap/reset',
  RAW: '/api/keymap/raw',
  SCHEMA: '/api/keymap/schema',
} as const;

async function handleRawKeymap(request: Request, context: ApiContext): Promise<Response> {
  if (request.method === HTTP_METHOD.GET) {
    return jsonResponse({ ok: true, data: { content: context.keymapRepo.getRawText() } });
  }
  try {
    const body = (await request.json()) as { content?: unknown };
    if (typeof body.content !== 'string') {
      return jsonResponse({ ok: false, error: 'Payload inválido. Envie { content: string }.' }, 400);
    }
    const saved = context.keymapRepo.saveRawText(body.content);
    return jsonResponse({ ok: true, data: { content: context.keymapRepo.getRawText(), keymap: saved } });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: error instanceof Error ? error.message : 'Conteúdo JSONC inválido.' }, 400);
  }
}

async function handleRootKeymap(request: Request, context: ApiContext): Promise<Response | null> {
  if (request.method === HTTP_METHOD.GET) {
    return jsonResponse({ ok: true, data: context.keymapRepo.load() });
  }
  if (request.method !== HTTP_METHOD.PUT) return null;
  try {
    const parsedConfig = KeymapConfigSchema.parse(await request.json());
    context.keymapRepo.save(parsedConfig);
    return jsonResponse({ ok: true, data: parsedConfig });
  } catch (error: unknown) {
    return jsonResponse(
      { ok: false, error: error instanceof Error ? error.message : 'Falha ao salvar configuração de atalhos' },
      400,
    );
  }
}

/**
 * Processa requisições HTTP direcionadas à fatia de atalhos de teclado.
 *
 * @param request - Requisição HTTP recebida pelo servidor Bun.
 * @param targetUrl - Objeto URL contendo parâmetros e rota.
 * @param context - Contexto global injetado da API.
 * @returns Response formatada ou null se a rota não corresponder a esta fatia.
 */
export async function handleKeymapRoutes(
  request: Request,
  targetUrl: URL,
  context: ApiContext,
): Promise<Response | null> {
  const pathname = targetUrl.pathname;
  if (!pathname.startsWith(KEYMAP_ROUTE.ROOT)) return null;

  if (pathname === KEYMAP_ROUTE.SCHEMA && request.method === HTTP_METHOD.GET) {
    return jsonResponse({ ok: true, data: buildKeymapJsonSchema() });
  }
  if (pathname === KEYMAP_ROUTE.RAW && (request.method === HTTP_METHOD.GET || request.method === HTTP_METHOD.POST)) {
    return handleRawKeymap(request, context);
  }
  if (pathname === KEYMAP_ROUTE.ROOT) {
    return handleRootKeymap(request, context);
  }
  if (pathname === KEYMAP_ROUTE.RESET && request.method === HTTP_METHOD.POST) {
    return jsonResponse({
      ok: true,
      data: context.keymapRepo.resetToDefaults(),
      message: 'Atalhos de teclado restaurados para os padrões de fábrica.',
    });
  }
  return null;
}
