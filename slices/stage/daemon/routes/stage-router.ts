/**
 * @module slices/stage/daemon/routes/stage-router
 * @description Roteador REST modular para controle do Monitor de Palco, Alertas Lower Thirds e Cronômetros (`/api/stage/*`).
 */

import type { Server } from 'bun';
import { authorizeSharedMutation } from '../../../../apps/daemon/src/api/cli-access-guard';
import { jsonResponse } from '../../../../apps/daemon/src/api/context';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';
import type { StageEngine } from '../stage-engine';

const STAGE_COUNTDOWN_ITEM_ID = 'stage_countdown' as const;
const TRUE_QUERY_VALUE = 'true' as const;

type StageRouteHandler = (
  request: Request,
  targetUrl: URL,
  context: ApiContext,
  stageEngine: StageEngine,
) => Promise<Response>;

async function handleGetState(
  _request: Request,
  _targetUrl: URL,
  _context: ApiContext,
  stageEngine: StageEngine,
): Promise<Response> {
  return jsonResponse({
    ok: true,
    data: stageEngine.getState(),
  });
}

async function handleCreateAlert(
  request: Request,
  _targetUrl: URL,
  _context: ApiContext,
  stageEngine: StageEngine,
): Promise<Response> {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const createdAlert = stageEngine.enqueueAlert({
      label: typeof body.label === 'string' ? body.label : undefined,
      message: typeof body.message === 'string' ? body.message : '',
      style: body.style as 'classic' | 'urgent' | 'minimal' | undefined,
      position: body.position as 'bottom' | 'top' | undefined,
      durationSeconds: typeof body.durationSeconds === 'number' ? body.durationSeconds : undefined,
    });

    return jsonResponse({
      ok: true,
      data: createdAlert,
      state: stageEngine.getState(),
    });
  } catch (error: unknown) {
    return jsonResponse(
      {
        ok: false,
        error: error instanceof Error ? error.message : 'Payload inválido para alerta Lower Third',
      },
      400,
    );
  }
}

async function handleDeleteAlert(
  _request: Request,
  targetUrl: URL,
  _context: ApiContext,
  stageEngine: StageEngine,
): Promise<Response> {
  const clearAll = targetUrl.searchParams.get('all') === TRUE_QUERY_VALUE;
  if (clearAll) {
    stageEngine.clearAllAlerts();
  } else {
    stageEngine.dismissActiveAlert();
  }

  return jsonResponse({
    ok: true,
    data: stageEngine.getState(),
  });
}

async function handleControlTimer(
  request: Request,
  _targetUrl: URL,
  context: ApiContext,
  stageEngine: StageEngine,
): Promise<Response> {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const action = (body.action as 'start' | 'pause' | 'reset') || 'start';
    const projectOnScreen = Boolean(body.projectOnScreen);
    const timerState = stageEngine.controlTimer({
      action,
      mode: body.mode as 'DURATION' | 'TARGET_TIME' | undefined,
      label: typeof body.label === 'string' ? body.label : undefined,
      durationSeconds: typeof body.durationSeconds === 'number' ? body.durationSeconds : undefined,
      targetTime: typeof body.targetTime === 'string' ? body.targetTime : undefined,
      textBefore: typeof body.textBefore === 'string' ? body.textBefore : undefined,
      textAfter: typeof body.textAfter === 'string' ? body.textAfter : undefined,
      projectOnScreen,
    });

    if (projectOnScreen && timerState.endTime) {
      context.fsm.dispatch({
        type: 'PRESENT_ITEM',
        itemId: STAGE_COUNTDOWN_ITEM_ID,
        mode: 'COUNTDOWN',
        foreground: {
          title: timerState.label,
          content: [timerState.textBefore, timerState.textAfter].filter(Boolean),
          slideIndex: 0,
          totalSlides: 1,
        },
      });
    } else if (
      context.fsm.getState().activeItemId === STAGE_COUNTDOWN_ITEM_ID &&
      (action === 'reset' || action === 'pause' || !projectOnScreen)
    ) {
      context.fsm.dispatch({ type: 'CLEAR_SCREEN' });
    }

    return jsonResponse({
      ok: true,
      data: timerState,
      state: stageEngine.getState(),
    });
  } catch (error: unknown) {
    return jsonResponse(
      {
        ok: false,
        error: error instanceof Error ? error.message : 'Payload inválido para controle de timer',
      },
      400,
    );
  }
}

async function handlePastorMessage(
  request: Request,
  _targetUrl: URL,
  _context: ApiContext,
  stageEngine: StageEngine,
): Promise<Response> {
  try {
    const body = (await request.json()) as {
      message?: string | null;
      level?: 'info' | 'warning' | 'urgent';
    };
    const pastorMessage = stageEngine.setPastorMessage(body.message ?? null, body.level ?? 'info');

    return jsonResponse({
      ok: true,
      data: pastorMessage,
      state: stageEngine.getState(),
    });
  } catch (error: unknown) {
    return jsonResponse(
      {
        ok: false,
        error: error instanceof Error ? error.message : 'Falha ao atualizar recado pastoral',
      },
      400,
    );
  }
}

async function handleUppercase(
  request: Request,
  _targetUrl: URL,
  _context: ApiContext,
  stageEngine: StageEngine,
): Promise<Response> {
  try {
    const body = (await request.json()) as { enabled?: boolean };
    stageEngine.setUppercaseMode(Boolean(body.enabled));
    return jsonResponse({
      ok: true,
      data: stageEngine.getState(),
    });
  } catch (error: unknown) {
    return jsonResponse(
      {
        ok: false,
        error: error instanceof Error ? error.message : 'Falha ao alternar modo maiúsculas do palco',
      },
      400,
    );
  }
}

const STAGE_PUBLIC_ROUTES: ReadonlySet<string> = new Set(['GET /api/stage/state']);

const STAGE_ROUTES: Record<string, StageRouteHandler> = {
  'GET /api/stage/state': handleGetState,
  'POST /api/stage/alert': handleCreateAlert,
  'DELETE /api/stage/alert': handleDeleteAlert,
  'POST /api/stage/timer': handleControlTimer,
  'POST /api/stage/pastor-message': handlePastorMessage,
  'POST /api/stage/uppercase': handleUppercase,
};

/**
 * Processa requisições HTTP direcionadas à fatia Stage (`/api/stage/*`).
 *
 * @param request - Requisição HTTP recebida pelo servidor Bun.
 * @param targetUrl - Objeto URL da requisição.
 * @param context - Contexto da API com motores e repositórios injetados.
 * @param serverInstance - Instância opcional do servidor Bun para checagem de loopback.
 * @returns Resposta HTTP ou null caso a rota não pertença a esta fatia.
 */
export async function handleStageRoutes(
  request: Request,
  targetUrl: URL,
  context: ApiContext,
  serverInstance?: Server<unknown>,
): Promise<Response | null> {
  const pathname = targetUrl.pathname;

  if (!pathname.startsWith('/api/stage')) {
    return null;
  }

  const stageEngine = context.stageEngine;
  if (!stageEngine) {
    return jsonResponse({ ok: false, error: 'StageEngine não inicializado' }, 500);
  }

  const routeKey = `${request.method} ${pathname}`;
  const routeHandler = STAGE_ROUTES[routeKey];
  if (!routeHandler) {
    return null;
  }

  if (!STAGE_PUBLIC_ROUTES.has(routeKey)) {
    const denied = authorizeSharedMutation(request, serverInstance, context);
    if (denied) return denied;
  }

  return routeHandler(request, targetUrl, context, stageEngine);
}
