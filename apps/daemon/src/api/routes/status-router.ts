/**
 * @module cordis/daemon/api/routes/status
 * @description Handler do endpoint de status e telemetria do daemon.
 */

import type { Server } from 'bun';
import { DEFAULT_CLI_CONFIG } from '@slices/navigation/contracts/cli-contracts';
import { resolveClientCounts } from '../cli-access-guard';
import { jsonResponse } from '../context';
import type { ApiContext } from '../context';

/**
 * Processa a requisição GET /api/status reportando integridade, estado da FSM, displays e CLI.
 *
 * @param context - Contexto da aplicação contendo instâncias de serviços.
 * @param serverInstance - Instância do servidor Bun para leitura de assinantes WebSocket.
 * @returns Resposta HTTP com JSON de telemetria.
 */
export function handleStatusRoute(context: ApiContext, serverInstance: Server<unknown>): Response {
  const clientCounts = resolveClientCounts(context);
  return jsonResponse({
    ok: true,
    port: serverInstance.port,
    fallbackFromPort: process.env.CORDIS_FALLBACK_FROM_PORT
      ? Number.parseInt(process.env.CORDIS_FALLBACK_FROM_PORT, 10)
      : undefined,
    state: context.fsm.getState(),
    clients: serverInstance.subscriberCount('screen-state'),
    clientCounts,
    songsCount: context.songRepo.count(),
    cli: context.cliConfigRepo ? context.cliConfigRepo.getConfig() : DEFAULT_CLI_CONFIG,
  });
}
