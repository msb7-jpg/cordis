/**
 * @module cordis/daemon/api/routes/fsm-router
 * @description Handler REST para comandos de despacho direto na Máquina de Estados Finita (`/api/fsm/*`).
 *
 * ## Responsabilidades:
 * - POST `/api/fsm/dispatch`: Recebe comandos tipados (`ActionCommand`) e despacha na FSM.
 * - GET `/api/fsm/state`: Retorna o estado atual da projeção (`ScreenState`).
 */

import type { Server } from 'bun';
import { ForegroundLayerSchema, type ActionCommand } from '@cordis/core';
import { authorizeCliMutation, resolveClientCounts } from '../cli-access-guard';
import type { ApiContext } from '../context';
import { jsonResponse } from '../context';

const FsmRoutes = {
  STATE: '/api/fsm/state',
  DISPATCH: '/api/fsm/dispatch',
} as const;

const HttpMethod = {
  GET: 'GET',
  POST: 'POST',
} as const;

/**
 * Processa requisições direcionadas à FSM da projeção.
 *
 * @param request - Requisição HTTP recebida pelo servidor Bun.
 * @param targetUrl - Objeto URL contendo rota e parâmetros.
 * @param context - Contexto global com serviços injetados.
 * @param serverInstance - Instância opcional do servidor Bun para validação de loopback.
 * @returns Response formatada ou null se a rota não corresponder a esta fatia.
 */
export async function handleFsmRoutes(
  request: Request,
  targetUrl: URL,
  context: ApiContext,
  serverInstance?: Server<unknown>,
): Promise<Response | null> {
  const pathname = targetUrl.pathname;

  if (!pathname.startsWith('/api/fsm')) {
    return null;
  }

  // 1. GET /api/fsm/state - Retorna estado atual da projeção
  if (pathname === FsmRoutes.STATE && request.method === HttpMethod.GET) {
    return jsonResponse({
      ok: true,
      data: context.fsm.getState(),
    });
  }

  // 2. POST /api/fsm/dispatch - Despacha comando na FSM (exige loopback + CLI ativa + operador conectado)
  if (pathname === FsmRoutes.DISPATCH && request.method === HttpMethod.POST) {
    const denied = authorizeCliMutation(request, serverInstance, context);
    if (denied) return denied;

    try {
      const body = (await request.json()) as { command?: ActionCommand };
      if (!body.command || !body.command.type) {
        return jsonResponse({ ok: false, error: 'Comando inválido ou tipo ausente' }, 400);
      }

      if (body.command.type === 'PRESENT_ITEM') {
        const parsedFg = ForegroundLayerSchema.safeParse(body.command.foreground);
        if (!parsedFg.success) {
          return jsonResponse({ ok: false, error: `foreground inválido: ${parsedFg.error.message}` }, 400);
        }
      }

      context.fsm.dispatch(body.command);
      const nextState = context.fsm.getState();

      return jsonResponse({
        ok: true,
        data: nextState,
        dispatched: body.command.type,
        clientCounts: resolveClientCounts(context),
      });
    } catch (error: unknown) {
      return jsonResponse(
        {
          ok: false,
          error: error instanceof Error ? error.message : 'Falha ao despachar comando na FSM',
        },
        400,
      );
    }
  }

  return null;
}
