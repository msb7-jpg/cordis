/**
 * @module slices/automation/daemon/routes/automation-router
 * @description Roteador REST modular para o motor de automações por grafo (`/api/automation/*`).
 */

import { ZodError } from 'zod';
import { jsonResponse } from '../../../../apps/daemon/src/api/context';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';
import {
  AutomationGraphSchema,
  ObsConnectionConfigSchema,
  validateGraphAcyclic,
  type TriggerType,
} from '../../contracts/automation-contracts';
import type { DagRunner } from '../dag-runner';
import { ObsClient } from '../obs-client';
import { handleLumikitReconnect, handleLumikitScenes, handleLumikitTest } from './lumikit-routes';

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
  OBS_TEST: '/api/automation/obs/test',
  OBS_RECONNECT: '/api/automation/obs/reconnect',
  LUMIKIT_TEST: '/api/automation/lumikit/test',
  LUMIKIT_RECONNECT: '/api/automation/lumikit/reconnect',
  LUMIKIT_SCENES: '/api/automation/lumikit/scenes',
  WEBHOOK_PREFIX: '/api/automation/webhook/',
} as const;

type AutomationRouteHandler = (request: Request, context: ApiContext) => Response | Promise<Response>;

const AUTOMATION_ROUTE_HANDLERS: ReadonlyMap<string, AutomationRouteHandler> = new Map<string, AutomationRouteHandler>([
  [`${HTTP_METHOD.GET}:${AUTOMATION_ROUTE.ROOT}`, (_request, context) => handleGetGraph(context)],
  [`${HTTP_METHOD.PUT}:${AUTOMATION_ROUTE.ROOT}`, (request, context) => handleSaveGraph(request, context)],
  [`${HTTP_METHOD.POST}:${AUTOMATION_ROUTE.TEST_TRIGGER}`, (request, context) => handleTestTrigger(request, context)],
  [`${HTTP_METHOD.POST}:${AUTOMATION_ROUTE.OBS_TEST}`, request => handleObsTest(request)],
  [`${HTTP_METHOD.POST}:${AUTOMATION_ROUTE.OBS_RECONNECT}`, (_request, context) => handleObsReconnect(context)],
  [`${HTTP_METHOD.POST}:${AUTOMATION_ROUTE.LUMIKIT_TEST}`, request => handleLumikitTest(request)],
  [`${HTTP_METHOD.POST}:${AUTOMATION_ROUTE.LUMIKIT_RECONNECT}`, (_request, context) => handleLumikitReconnect(context)],
  [
    `${HTTP_METHOD.GET}:${AUTOMATION_ROUTE.LUMIKIT_SCENES}`,
    (request, context) => handleLumikitScenes(new URL(request.url), context),
  ],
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

async function handleGetGraph(context: ApiContext): Promise<Response> {
  const graph = context.automationRepo.load();
  const obsStatus = context.obsClient?.getStatus() ?? {
    connected: false,
    host: graph.obsConnection.host,
    port: graph.obsConnection.port,
  };
  const lumikitStatus = context.lumikitClient
    ? await context.lumikitClient.refreshStatus(1200)
    : {
        connected: false,
        host: graph.lumikitConnection.host,
        port: graph.lumikitConnection.port,
      };
  return jsonResponse({ ok: true, data: { graph, obsStatus, lumikitStatus } });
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

const NODES_SECTION = 'nodes' as const;

const AUTOMATION_FIELD_LABELS: Readonly<Record<string, string>> = {
  kind: 'tipo de nó',
  label: 'nome do nó',
  title: 'título',
  description: 'mensagem',
  url: 'URL',
  durationMs: 'duração',
  timeoutMs: 'tempo limite',
  variant: 'tipo de notificação',
};

function formatZodAutomationIssue(first: ZodError['issues'][number], rawBody?: unknown): string {
  const [section, index, field] = first.path;
  const bodyNodes = (rawBody as { nodes?: Array<{ label?: string }> } | undefined)?.nodes;
  const label = section === NODES_SECTION && typeof index === 'number' ? bodyNodes?.[index]?.label : undefined;
  const fieldName = typeof field === 'string' ? (AUTOMATION_FIELD_LABELS[field] ?? field) : null;
  if (!label) {
    return fieldName ? `Configuração inválida no campo ${fieldName}.` : 'Configuração de automação inválida.';
  }
  return fieldName
    ? `Configuração inválida no nó "${label}" (${fieldName}).`
    : `Configuração inválida no nó "${label}".`;
}

function formatAutomationError(error: unknown, fallback: string, rawBody?: unknown): string {
  if (error instanceof ZodError && error.issues[0]) {
    return formatZodAutomationIssue(error.issues[0], rawBody);
  }
  return error instanceof Error ? error.message : fallback;
}

async function handleSaveGraph(request: Request, context: ApiContext): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
    const parsedGraph = AutomationGraphSchema.parse(body);

    const validation = validateGraphAcyclic(parsedGraph.nodes, parsedGraph.edges);
    if (!validation.isValid) {
      return jsonResponse({ ok: false, error: `Grafo inválido: ${validation.error}` }, 400);
    }

    const previousGraph = context.automationRepo.load();
    if (context.trashRepo) {
      const nextFlowIds = new Set((parsedGraph.flows ?? []).map(flow => flow.id));
      for (const removedFlow of previousGraph.flows ?? []) {
        if (nextFlowIds.has(removedFlow.id)) continue;
        const removedNodes = previousGraph.nodes.filter(node => node.flowId === removedFlow.id);
        const removedNodeIds = new Set(removedNodes.map(node => node.id));
        const removedEdges = previousGraph.edges.filter(
          edge => removedNodeIds.has(edge.source) || removedNodeIds.has(edge.target),
        );
        context.trashRepo.recordDeletedLogicalItem({
          kind: 'FLOW',
          name: removedFlow.name,
          metadata: { flow: removedFlow, nodes: removedNodes, edges: removedEdges },
        });
      }
    }
    context.automationRepo.save(parsedGraph);
    const prevObs = previousGraph.obsConnection;
    const nextObs = parsedGraph.obsConnection;
    if (
      prevObs.host !== nextObs.host ||
      prevObs.port !== nextObs.port ||
      prevObs.password !== nextObs.password ||
      prevObs.autoReconnect !== nextObs.autoReconnect
    ) {
      context.obsClient?.reconfigure(nextObs);
    }
    const prevLumikit = previousGraph.lumikitConnection;
    const nextLumikit = parsedGraph.lumikitConnection;
    if (prevLumikit.host !== nextLumikit.host || prevLumikit.port !== nextLumikit.port) {
      context.lumikitClient?.reconfigure(nextLumikit);
    }
    return jsonResponse({ ok: true, data: parsedGraph });
  } catch (error: unknown) {
    return jsonResponse({ ok: false, error: formatAutomationError(error, 'Falha ao salvar automações', body) }, 400);
  }
}

async function handleObsTest(request: Request): Promise<Response> {
  try {
    const body = await request.json();
    const config = ObsConnectionConfigSchema.parse(body);
    const result = await ObsClient.testConnection(config, 2500);
    return jsonResponse({ ok: true, data: result });
  } catch (error: unknown) {
    return jsonResponse(
      { ok: false, error: error instanceof Error ? error.message : 'Falha ao testar conexão com OBS' },
      400,
    );
  }
}

function handleObsReconnect(context: ApiContext): Response {
  const graph = context.automationRepo.load();
  context.obsClient?.reconfigure(graph.obsConnection);
  const obsStatus = context.obsClient?.getStatus() ?? {
    connected: false,
    host: graph.obsConnection.host,
    port: graph.obsConnection.port,
  };
  return jsonResponse({ ok: true, data: obsStatus });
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
