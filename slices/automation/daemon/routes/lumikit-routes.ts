/**
 * @module slices/automation/daemon/routes/lumikit-routes
 * @description Handlers HTTP REST para teste de conexão, reconexão e listagem de cenas/ícones/blackout do Lumikit SHOW.
 */

import { jsonResponse } from '../../../../apps/daemon/src/api/context';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';
import { LumikitConnectionConfigSchema } from '../../contracts/lumikit-contracts';
import { LumikitClient } from '../lumikit-client';

/**
 * Testa conectividade pontual com um servidor Lumikit SHOW WebRemote.
 *
 * @param request - Requisição contendo host e porta.
 * @returns Resultado do teste de status do show.
 */
export async function handleLumikitTest(request: Request): Promise<Response> {
  try {
    const body = await request.json();
    const config = LumikitConnectionConfigSchema.parse(body);
    const result = await LumikitClient.testConnection(config, 2500);
    return jsonResponse({ ok: true, data: result });
  } catch (error: unknown) {
    return jsonResponse(
      { ok: false, error: error instanceof Error ? error.message : 'Falha ao testar conexão com Lumikit' },
      400,
    );
  }
}

/**
 * Reconfigura e atualiza o status de conexão do cliente Lumikit com os dados salvos.
 *
 * @param context - Contexto global da API.
 * @returns Status atualizado do Lumikit SHOW.
 */
export async function handleLumikitReconnect(context: ApiContext): Promise<Response> {
  const graph = context.automationRepo.load();
  context.lumikitClient?.reconfigure(graph.lumikitConnection);
  const status = context.lumikitClient
    ? await context.lumikitClient.refreshStatus(2000)
    : {
        connected: false,
        host: graph.lumikitConnection.host,
        port: graph.lumikitConnection.port,
      };
  return jsonResponse({ ok: true, data: status });
}

/**
 * Retorna as 16 cenas (nome, cor RGB/hex, ícone RLE e estado ativo) e blackout de uma página.
 *
 * @param targetUrl - URL com query param opcional `page` (0-indexed).
 * @param context - Contexto global da API.
 * @returns Lista de cenas normalizadas, cena ativa e estado de blackout.
 */
export async function handleLumikitScenes(targetUrl: URL, context: ApiContext): Promise<Response> {
  if (!context.lumikitClient) {
    return jsonResponse({ ok: false, error: 'Cliente Lumikit indisponível no daemon.' }, 503);
  }
  const pageParam = targetUrl.searchParams.get('page') ?? '0';
  const page = Number.parseInt(pageParam, 10);
  const safePage = Number.isNaN(page) ? 0 : Math.max(0, Math.min(99, page));
  try {
    const payload = await context.lumikitClient.getScenes(safePage, 2000);
    return jsonResponse({ ok: true, data: payload });
  } catch (error: unknown) {
    return jsonResponse(
      { ok: false, error: error instanceof Error ? error.message : 'Falha ao consultar cenas do Lumikit' },
      502,
    );
  }
}
