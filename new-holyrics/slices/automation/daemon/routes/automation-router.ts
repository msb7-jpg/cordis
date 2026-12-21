/**
 * @module slices/automation/daemon/routes/automation-router
 * @description Roteador REST modular para o motor de automações por grafo (`/api/automation/*`).
 */

import { jsonResponse } from '../../../../apps/daemon/src/api/context';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';
import { AutomationGraphSchema, validateGraphAcyclic, type TriggerType } from '../../contracts/automation-contracts';
import type { DagRunner } from '../dag-runner';

const HTTP_METHOD = {
  GET: 'GET',
  PUT: 'PUT',
  POST: 'POST',
  DELETE: 'DELETE',
} as const;

const AUTOMATION_ROUTE = {
  ROOT: '/api/automation',
  TEST_TRIGGER: '/api/automation/test-trigger',
  HISTORY: '/api/automation/history',
  WEBHOOK_PREFIX: '/api/automation/webhook/',
} as const;

type AutomationRouteHandler = (request: Request, context: ApiContext) => Response | Promise<Response>;

const AUTOMATION_ROUTE_HANDLERS: ReadonlyMap<string, AutomationRouteHandler> = new Map<string, AutomationRouteHandler>([
  [`${HTTP_METHOD.GET}:${AUTOMATION_ROUTE.ROOT}`, (_request, context) => handleGetGraph(context)],
  [`${HTTP_METHOD.PUT}:${AUTOMATION_ROUTE.ROOT}`, (request, context) => handleSaveGraph(request, context)],
  [`${HTTP_METHOD.POST}:${AUTOMATION_ROUTE.TEST_TRIGGER}`, (request, context) => handleTestTrigger(request, context)],
  [
    `${HTTP_METHOD.GET}:${AUTOMATION_ROUTE.HISTORY}`,
    (_request, context) => jsonResponse({ ok: true, data: context.dagRunner.getHistory() }),
  ],
  [`${HTTP_METHOD.DELETE}:${AUTOMATION_ROUTE.HISTORY}`, (_request, context) => handleClearHistory(context.dagRunner)],
]);

function handleClearHistory(dagRunner: DagRunner): Response {
  dagRunner.clearHistory();
  return jsonResponse({ ok: true });
}

/**
 * Processa requisições HTTP direcionadas ao motor de automação.
 *
 * @param request - Requisição HTTP recebida pelo servidor Bun.
 * @param targetUrl - Objeto URL contendo parâmetros e rota.
 * @param context - Contexto global com repositórios e instâncias da FSM.
 * @returns Response formatada ou null caso a rota não pertença a esta fatia.
 */
export async function handleAutomationRoutes(
  request: Request,
  targetUrl: URL,
  context: ApiContext,
): Promise<Response | null> {
  const pathname = targetUrl.pathname;

  if (!pathname.startsWith(AUTOMATION_ROUTE.ROOT)) {
    return null;
  }

  const handler = AUTOMATION_ROUTE_HANDLERS.get(`${request.method}:${pathname}`);
  if (handler) {
    return handler(request, context);
  }

  if (pathname.startsWith(AUTOMATION_ROUTE.WEBHOOK_PREFIX) && request.method === HTTP_METHOD.POST) {
    return handleWebhookTrigger(pathname, context);
  }

  return null;
}

function handleGetGraph(context: ApiContext): Response {
  const graph = context.automationRepo.load();
  const obsStatus = context.obsClient?.getStatus() ?? {
    connected: false,
    host: graph.obsConnection.host,
    port: graph.obsConnection.port,
  };
  return jsonResponse({ ok: true, data: { graph, obsStatus } });
}

async function handleWebhookTrigger(pathname: string, context: ApiContext): Promise<Response> {
  const triggerId = pathname.replace(AUTOMATION_ROUTE.WEBHOOK_PREFIX, '');
  if (!triggerId) {
    return jsonResponse({ ok: false, error: 'triggerId ausente na rota' }, 400);
  }

  await context.dagRunner.executeTrigger('ON_HTTP_WEBHOOK', {
    triggerType: 'ON_HTTP_WEBHOOK',
    state: context.fsm.getState(),
    webhookTriggerId: triggerId,
  });

  return jsonResponse({ ok: true, message: `Webhook ${triggerId} processado com sucesso` });
}

async function handleSaveGraph(request: Request, context: ApiContext): Promise<Response> {
  try {
    const body = await request.json();
    const parsedGraph = AutomationGraphSchema.parse(body);

    const validation = validateGraphAcyclic(parsedGraph.nodes, parsedGraph.edges);
    if (!validation.isValid) {
      return jsonResponse({ ok: false, error: `Grafo inválido: ${validation.error}` }, 400);
    }

    context.automationRepo.save(parsedGraph);
    return jsonResponse({ ok: true, data: parsedGraph });
  } catch (error: unknown) {
    return jsonResponse(
      { ok: false, error: error instanceof Error ? error.message : 'Falha ao salvar automações' },
      400,
    );
  }
}

async function handleTestTrigger(request: Request, context: ApiContext): Promise<Response> {
  try {
    const body = (await request.json()) as { triggerType: TriggerType; flowId?: string };
    const result = await context.dagRunner.executeTrigger(body.triggerType, {
      triggerType: body.triggerType,
      state: context.fsm.getState(),
      flowId: body.flowId,
    });
    const latest = context.dagRunner.getHistory()[0];
    return jsonResponse({
      ok: true,
      message: latest?.details || `Gatilho ${body.triggerType} executado`,
      steps: result.steps,
      history: context.dagRunner.getHistory().slice(0, 10),
    });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: error instanceof Error ? error.message : 'Falha ao testar gatilho' }, 400);
  }
}
