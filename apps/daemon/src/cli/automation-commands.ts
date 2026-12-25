/**
 * @module cordis/daemon/cli/automation-commands
 * @description Comandos CLI para inspeção, execução e depuração de fluxos DAG (`automation`).
 */

import type { CliCommandHandler, CliContext } from './client';
import { exitWithCliError, requestApi } from './client';

interface AutomationFlowSummary {
  id: string;
  name: string;
  enabled: boolean;
}

interface AutomationNodeSummary {
  id: string;
  flowId?: string;
  kind: string;
  label: string;
  triggerConfig?: { type: string; webhookTriggerId?: string };
  conditionConfig?: { field: string; operator: string; value: string };
  actionObsConfig?: Record<string, unknown>;
  actionHttpConfig?: Record<string, unknown>;
  actionFsmConfig?: Record<string, unknown>;
  actionDelayConfig?: Record<string, unknown>;
}

interface AutomationEdgeSummary {
  id: string;
  source: string;
  target: string;
  conditionOutcome: string;
}

interface AutomationGraphResponse {
  ok: boolean;
  data: {
    graph: {
      enabled: boolean;
      flows?: AutomationFlowSummary[];
      nodes: AutomationNodeSummary[];
      edges: AutomationEdgeSummary[];
    };
    obsStatus: { connected: boolean; host: string; port: number };
  };
}

interface ExecutionStepSummary {
  nodeId: string;
  kind: string;
  label: string;
  status: string;
  durationMs: number;
  summary: string;
  input?: Record<string, unknown>;
  output?: Record<string, unknown>;
  error?: string;
}

interface ExecutionHistoryEntrySummary {
  id: string;
  timestamp: number;
  triggerType: string;
  flowId?: string;
  nodesExecuted: number;
  status: string;
  details: string;
  steps: ExecutionStepSummary[];
}

interface HistoryResponse {
  ok: boolean;
  data: ExecutionHistoryEntrySummary[];
}

interface TestTriggerResponse {
  ok: boolean;
  message: string;
  steps?: ExecutionStepSummary[];
}

const DEFAULT_FLOW_ID = 'default';
const DEFAULT_TRIGGER = 'ON_SLIDE_CHANGE';

function resolveFlows(graph: AutomationGraphResponse['data']['graph']): AutomationFlowSummary[] {
  if (graph.flows && graph.flows.length > 0) {
    return graph.flows;
  }
  return [{ id: DEFAULT_FLOW_ID, name: 'Fluxo Principal', enabled: graph.enabled }];
}

function filterFlowNodes(nodes: AutomationNodeSummary[], flowId: string): AutomationNodeSummary[] {
  const matched = nodes.filter(node => node.flowId === flowId);
  if (matched.length > 0) return matched;
  return flowId === DEFAULT_FLOW_ID ? nodes.filter(node => !node.flowId) : [];
}

function filterFlowEdges(edges: AutomationEdgeSummary[], nodeIds: ReadonlySet<string>): AutomationEdgeSummary[] {
  return edges.filter(edge => nodeIds.has(edge.source) || nodeIds.has(edge.target));
}

function findNodeConfig(node: AutomationNodeSummary): Record<string, unknown> {
  return (
    node.triggerConfig ??
    node.conditionConfig ??
    node.actionObsConfig ??
    node.actionHttpConfig ??
    node.actionFsmConfig ??
    node.actionDelayConfig ??
    {}
  );
}

function printJson(payload: unknown): void {
  console.log(JSON.stringify(payload, null, 2));
}

function printStepSummary(step: ExecutionStepSummary): void {
  console.log(`    - [${step.status}] ${step.nodeId} (${step.label}) • ${step.durationMs}ms`);
  if (step.error) {
    console.log(`      Erro: ${step.error}`);
  }
}

async function handleStatus(context: CliContext): Promise<boolean> {
  const result = await requestApi<AutomationGraphResponse>(context, '/api/automation');
  if (context.isJson) {
    printJson(result);
    return true;
  }
  const { graph, obsStatus } = result.data;
  console.log('\n\x1b[1m--- AUTOMAÇÃO LITÚRGICA (DAG) ---\x1b[0m');
  console.log(`Status do Grafo:   ${graph.enabled ? '\x1b[32mAtivo\x1b[0m' : '\x1b[31mDesativado\x1b[0m'}`);
  console.log(`Total de Fluxos:   \x1b[33m${resolveFlows(graph).length}\x1b[0m`);
  console.log(`Total de Nós:      \x1b[33m${graph.nodes.length}\x1b[0m`);
  console.log(
    `OBS WebSocket v5:  ${obsStatus.connected ? `\x1b[32mConectado\x1b[0m (${obsStatus.host}:${obsStatus.port})` : '\x1b[31mDesconectado\x1b[0m'}\n`,
  );
  return true;
}

async function handleList(context: CliContext): Promise<boolean> {
  const result = await requestApi<AutomationGraphResponse>(context, '/api/automation');
  const flows = resolveFlows(result.data.graph);
  const items = flows.map(flow => {
    const flowNodes = filterFlowNodes(result.data.graph.nodes, flow.id);
    const nodeIds = new Set(flowNodes.map(node => node.id));
    const flowEdges = filterFlowEdges(result.data.graph.edges, nodeIds);
    return { ...flow, nodesCount: flowNodes.length, edgesCount: flowEdges.length };
  });

  if (context.isJson) {
    printJson({ ok: true, data: items, obsStatus: result.data.obsStatus });
    return true;
  }
  console.log('\n\x1b[1m--- FLUXOS DE AUTOMAÇÃO ---\x1b[0m');
  for (const flow of items) {
    const status = flow.enabled ? '\x1b[32mAtivo\x1b[0m' : '\x1b[31mPausado\x1b[0m';
    console.log(
      `  [\x1b[33m${flow.id}\x1b[0m] ${flow.name} • ${status} (${flow.nodesCount} nós, ${flow.edgesCount} arestas)`,
    );
  }
  console.log();
  return true;
}

async function handleGet(context: CliContext): Promise<boolean> {
  const flowId = context.tertiary;
  if (!flowId) {
    exitWithCliError(context, 'INVALID_ARGUMENT', 'Uso: cordis automation get <flowId>');
  }
  const result = await requestApi<AutomationGraphResponse>(context, '/api/automation');
  const nodes = filterFlowNodes(result.data.graph.nodes, flowId);
  const nodeIds = new Set(nodes.map(node => node.id));
  const edges = filterFlowEdges(result.data.graph.edges, nodeIds);

  if (context.isJson) {
    printJson({ ok: true, data: { flowId, nodes, edges } });
    return true;
  }
  console.log(`\n\x1b[1mFluxo:\x1b[0m \x1b[36m${flowId}\x1b[0m (${nodes.length} nós, ${edges.length} arestas)`);
  for (const node of nodes) {
    console.log(`  • [\x1b[33m${node.kind}\x1b[0m] ${node.id} — ${node.label}`);
  }
  if (edges.length > 0) {
    console.log('\n\x1b[1mArestas:\x1b[0m');
    for (const edge of edges) {
      console.log(`  ${edge.source} → ${edge.target} (${edge.conditionOutcome})`);
    }
  }
  console.log();
  return true;
}

async function handleRun(context: CliContext): Promise<boolean> {
  const flowId = context.tertiary || undefined;
  let triggerType = DEFAULT_TRIGGER;

  if (flowId) {
    const graphResult = await requestApi<AutomationGraphResponse>(context, '/api/automation');
    const flowNodes = filterFlowNodes(graphResult.data.graph.nodes, flowId);
    const triggerNode = flowNodes.find(node => node.triggerConfig?.type);
    if (triggerNode?.triggerConfig?.type) {
      triggerType = triggerNode.triggerConfig.type;
    }
  }

  const result = await requestApi<TestTriggerResponse>(context, '/api/automation/test-trigger', {
    method: 'POST',
    body: JSON.stringify({ triggerType, flowId }),
  });

  if (context.isJson) {
    printJson(result);
    return true;
  }
  console.log(`\x1b[32m✔\x1b[0m Fluxo executado (${flowId ?? 'todos'} / ${triggerType}): ${result.message}`);
  for (const step of result.steps ?? []) {
    printStepSummary(step);
  }
  return true;
}

async function handleTrigger(context: CliContext): Promise<boolean> {
  const triggerType = context.tertiary || DEFAULT_TRIGGER;
  const result = await requestApi<TestTriggerResponse>(context, '/api/automation/test-trigger', {
    method: 'POST',
    body: JSON.stringify({ triggerType }),
  });
  if (context.isJson) {
    printJson(result);
    return true;
  }
  console.log(`\x1b[32m✔\x1b[0m Gatilho ${triggerType} disparado no motor DAG.`);
  return true;
}

async function handleLogs(context: CliContext): Promise<boolean> {
  const result = await requestApi<HistoryResponse>(context, '/api/automation/history');
  if (context.isJson) {
    printJson(result);
    return true;
  }
  console.log('\n\x1b[1m--- HISTÓRICO DE EXECUÇÕES DAG ---\x1b[0m');
  if (result.data.length === 0) {
    console.log('  Nenhuma execução registrada.\n');
    return true;
  }
  for (const entry of result.data.slice(0, 15)) {
    const time = new Date(entry.timestamp).toLocaleTimeString('pt-BR');
    console.log(
      `  [${time}] \x1b[33m${entry.status}\x1b[0m ${entry.triggerType} (${entry.flowId ?? DEFAULT_FLOW_ID}) — ${entry.details}`,
    );
  }
  console.log();
  return true;
}

function printNodeReport(
  flowId: string,
  node: AutomationNodeSummary,
  latestStep: { entryId: string; timestamp: number; step: ExecutionStepSummary } | undefined,
  isJson: boolean,
): void {
  const payload = {
    ok: true,
    data: { flowId, node, config: findNodeConfig(node), latestExecution: latestStep ?? null },
  };
  if (isJson) {
    printJson(payload);
    return;
  }
  console.log(`\n\x1b[1mNó:\x1b[0m \x1b[36m${node.id}\x1b[0m (${node.kind}) — ${node.label}`);
  console.log(`Config: ${JSON.stringify(findNodeConfig(node))}`);
  if (!latestStep) {
    console.log('Última execução: nenhum registro encontrado.\n');
    return;
  }
  console.log(`Última execução (${latestStep.step.status}, ${latestStep.step.durationMs}ms):`);
  console.log(`  Input:  ${JSON.stringify(latestStep.step.input ?? {})}`);
  console.log(`  Output: ${JSON.stringify(latestStep.step.output ?? {})}`);
  if (latestStep.step.error) console.log(`  Error:  ${latestStep.step.error}`);
  console.log();
}

async function handleNode(context: CliContext): Promise<boolean> {
  const flowId = context.positionals[2];
  const nodeId = context.positionals[3];
  if (!flowId || !nodeId) {
    exitWithCliError(context, 'INVALID_ARGUMENT', 'Uso: cordis automation node <flowId> <nodeId>');
  }

  const [graphResult, historyResult] = await Promise.all([
    requestApi<AutomationGraphResponse>(context, '/api/automation'),
    requestApi<HistoryResponse>(context, '/api/automation/history'),
  ]);

  const flowNodes = filterFlowNodes(graphResult.data.graph.nodes, flowId);
  const node =
    flowNodes.find(item => item.id === nodeId) ?? graphResult.data.graph.nodes.find(item => item.id === nodeId);
  if (!node) {
    exitWithCliError(context, 'NOT_FOUND', `Nó "${nodeId}" não encontrado no fluxo "${flowId}".`);
  }

  const latestStep = historyResult.data
    .flatMap(entry => entry.steps.map(step => ({ entryId: entry.id, timestamp: entry.timestamp, step })))
    .find(item => item.step.nodeId === nodeId);
  printNodeReport(flowId, node, latestStep, context.isJson);
  return true;
}

const AUTOMATION_SUBCOMMANDS: Record<string, CliCommandHandler> = {
  '': handleList,
  list: handleList,
  get: handleGet,
  run: handleRun,
  logs: handleLogs,
  history: handleLogs,
  node: handleNode,
  status: handleStatus,
  trigger: handleTrigger,
};

/**
 * Mapa de comandos CLI do motor de automações DAG.
 */
export const AUTOMATION_COMMANDS: Record<string, CliCommandHandler> = {
  automation: async context => {
    const handler = AUTOMATION_SUBCOMMANDS[context.secondary];
    return handler ? handler(context) : false;
  },
};
