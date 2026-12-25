/**
 * @module cordis/daemon/api/routes/cli-router
 * @description Roteador REST loopback para leitura e alteração da configuração opt-in da CLI (`/api/cli/config`).
 */

import type { Server } from 'bun';
import { DEFAULT_CLI_CONFIG, UpdateCliConfigPayloadSchema } from '@slices/navigation/contracts/cli-contracts';
import { requireLoopbackAccess, resolveClientCounts } from '../cli-access-guard';
import type { ApiContext } from '../context';
import { jsonResponse } from '../context';

const CLI_CONFIG_ROUTE = '/api/cli/config' as const;
const HTTP_METHOD_GET = 'GET' as const;
const HTTP_METHOD_PUT = 'PUT' as const;
const HTTP_METHOD_POST = 'POST' as const;

/**
 * Processa requisições HTTP direcionadas a `/api/cli/config`.
 *
 * @param request - Requisição HTTP recebida.
 * @param targetUrl - URL da requisição.
 * @param context - Contexto global da API.
 * @param serverInstance - Instância do servidor Bun para checagem de loopback.
 * @returns Resposta HTTP ou `null` se a rota não corresponder.
 */
export async function handleCliRoutes(
  request: Request,
  targetUrl: URL,
  context: ApiContext,
  serverInstance?: Server<unknown>,
): Promise<Response | null> {
  if (targetUrl.pathname !== CLI_CONFIG_ROUTE) {
    return null;
  }

  const denied = requireLoopbackAccess(request, serverInstance);
  if (denied) return denied;

  const repo = context.cliConfigRepo;

  if (request.method === HTTP_METHOD_GET) {
    return jsonResponse({
      ok: true,
      data: {
        config: repo ? repo.getConfig() : DEFAULT_CLI_CONFIG,
        clientCounts: resolveClientCounts(context),
      },
    });
  }

  if (request.method === HTTP_METHOD_PUT || request.method === HTTP_METHOD_POST) {
    if (!repo) {
      return jsonResponse({ ok: false, error: 'CliConfigRepository não inicializado' }, 500);
    }
    try {
      const body = await request.json();
      const parsed = UpdateCliConfigPayloadSchema.parse(body);
      const saved = repo.updateConfig(parsed);
      return jsonResponse({
        ok: true,
        data: {
          config: saved,
          clientCounts: resolveClientCounts(context),
        },
      });
    } catch (error: unknown) {
      return jsonResponse(
        {
          ok: false,
          error: error instanceof Error ? error.message : 'Configuração da CLI inválida',
        },
        400,
      );
    }
  }

  return jsonResponse({ ok: false, error: 'Método não permitido' }, 405);
}
