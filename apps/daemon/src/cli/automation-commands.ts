/**
 * @module cordis/daemon/cli/automation-commands
 * @description Registro Commander para inspeção, execução e depuração de fluxos DAG (`automation`).
 */

import type { Command } from 'commander';
import type {
  AutomationEdgeSummary,
  AutomationFlowSummary,
  AutomationGraphResponse,
  AutomationNodeSummary,
  ExecutionStepSummary,
  HistoryResponse,
  TestTriggerResponse,
} from './automation-types';
import type { CliContext } from './client';
import { exitWithCliError, requestApi, resolveCliContext } from './client';

const DEFAULT_FLOW_ID = 'default';
const DEFAULT_TRIGGER = 'ON_SLIDE_CHANGE';

function resolveFlows(graph: AutomationGraphResponse['data']['graph']): AutomationFlowSummary[] {
  if (graph.flows && graph.flows.length > 0) return graph.flows;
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
  if (step.error) console.log(`      Erro: ${step.error}`);
}

async function handleList(context: CliContext): Promise<void> {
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
    return;
  }
  console.log('\n\x1b[1m--- FLUXOS DE AUTOMAÇÃO ---\x1b[0m');
  for (const flow of items) {
    const status = flow.enabled ? '\x1b[32mAtivo\x1b[0m' : '\x1b[31mPausado\x1b[0m';
    console.log(
      `  [\x1b[33m${flow.id}\x1b[0m] ${flow.name} • ${status} (${flow.nodesCount} nós, ${flow.edgesCount} arestas)`,
    );
  }
  console.log();
}

async function handleLogs(context: CliContext): Promise<void> {
  const result = await requestApi<HistoryResponse>(context, '/api/automation/history');
  if (context.isJson) {
    printJson(result);
    return;
  }
  console.log('\n\x1b[1m--- HISTÓRICO DE EXECUÇÕES DAG ---\x1b[0m');
  if (result.data.length === 0) {
    console.log('  Nenhuma execução registrada.\n');
    return;
  }
  for (const entry of result.data.slice(0, 15)) {
    const time = new Date(entry.timestamp).toLocaleTimeString('pt-BR');
    console.log(
      `  [${time}] \x1b[33m${entry.status}\x1b[0m ${entry.triggerType} (${entry.flowId ?? DEFAULT_FLOW_ID}) — ${entry.details}`,
    );
  }
  console.log();
}

/**
 * Registra os subcomandos `automation` no programa Commander.
 *
 * @param program - Instância raiz do Commander.
 */
export function registerAutomationCommands(program: Command): void {
  const automation = program
    .command('automation')
    .description('Inspeção e teste de fluxos de automação DAG')
    .action(async (_opts, cmd: Command) => {
      await handleList(resolveCliContext(cmd));
    });

  automation
    .command('list')
    .description('Lista todos os fluxos de automação configurados')
    .action(async (_opts, cmd: Command) => {
      await handleList(resolveCliContext(cmd));
    });

  automation
    .command('status')
    .description('Exibe o grafo ativo e status do OBS v5')
    .action(async (_opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const result = await requestApi<AutomationGraphResponse>(context, '/api/automation');
      if (context.isJson) {
        printJson(result);
        return;
      }
      const { graph, obsStatus } = result.data;
      console.log('\n\x1b[1m--- AUTOMAÇÃO LITÚRGICA (DAG) ---\x1b[0m');
      console.log(`Status do Grafo:   ${graph.enabled ? '\x1b[32mAtivo\x1b[0m' : '\x1b[31mDesativado\x1b[0m'}`);
      console.log(`Total de Fluxos:   \x1b[33m${resolveFlows(graph).length}\x1b[0m`);
      console.log(`Total de Nós:      \x1b[33m${graph.nodes.length}\x1b[0m`);
      console.log(
        `OBS WebSocket v5:  ${obsStatus.connected ? `\x1b[32mConectado\x1b[0m (${obsStatus.host}:${obsStatus.port})` : '\x1b[31mDesconectado\x1b[0m'}\n`,
      );
    });

  automation
    .command('get <flowId>')
    .description('Exibe nós e arestas de um fluxo específico')
    .action(async (flowId: string, _opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const result = await requestApi<AutomationGraphResponse>(context, '/api/automation');
      const nodes = filterFlowNodes(result.data.graph.nodes, flowId);
      const nodeIds = new Set(nodes.map(node => node.id));
      const edges = filterFlowEdges(result.data.graph.edges, nodeIds);
      if (context.isJson) {
        printJson({ ok: true, data: { flowId, nodes, edges } });
        return;
      }
      console.log(`\n\x1b[1mFluxo:\x1b[0m \x1b[36m${flowId}\x1b[0m (${nodes.length} nós, ${edges.length} arestas)`);
      for (const node of nodes) {
        console.log(`  • [\x1b[33m${node.kind}\x1b[0m] ${node.id} — ${node.label}`);
      }
      if (edges.length > 0) {
        console.log('\n\x1b[1mArestas:\x1b[0m');
        for (const edge of edges) console.log(`  ${edge.source} → ${edge.target} (${edge.conditionOutcome})`);
      }
      console.log();
    });

  automation
    .command('run [flowId]')
    .description('Executa/testa um fluxo ou gatilho padrão')
    .action(async (flowId: string | undefined, _opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      let triggerType = DEFAULT_TRIGGER;
      if (flowId) {
        const graphResult = await requestApi<AutomationGraphResponse>(context, '/api/automation');
        const triggerNode = filterFlowNodes(graphResult.data.graph.nodes, flowId).find(
          node => node.triggerConfig?.type,
        );
        if (triggerNode?.triggerConfig?.type) triggerType = triggerNode.triggerConfig.type;
      }
      const result = await requestApi<TestTriggerResponse>(context, '/api/automation/test-trigger', {
        method: 'POST',
        body: JSON.stringify({ triggerType, flowId }),
      });
      if (context.isJson) {
        printJson(result);
        return;
      }
      console.log(`\x1b[32m✔\x1b[0m Fluxo executado (${flowId ?? 'todos'} / ${triggerType}): ${result.message}`);
      for (const step of result.steps ?? []) printStepSummary(step);
    });

  automation
    .command('trigger [triggerType]')
    .description('Dispara gatilho de teste (ex.: ON_SLIDE_CHANGE)')
    .action(async (triggerType: string | undefined, _opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const effectiveTrigger = triggerType || DEFAULT_TRIGGER;
      const result = await requestApi<TestTriggerResponse>(context, '/api/automation/test-trigger', {
        method: 'POST',
        body: JSON.stringify({ triggerType: effectiveTrigger }),
      });
      if (context.isJson) printJson(result);
      else console.log(`\x1b[32m✔\x1b[0m Gatilho ${effectiveTrigger} disparado no motor DAG.`);
    });

  automation
    .command('logs')
    .alias('history')
    .description('Exibe o histórico de execuções')
    .action(async (_opts, cmd: Command) => {
      await handleLogs(resolveCliContext(cmd));
    });

  automation
    .command('node <flowId> <nodeId>')
    .description('Inspeciona configuração e I/O recente de um nó')
    .action(async (flowId: string, nodeId: string, _opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const [graphResult, historyResult] = await Promise.all([
        requestApi<AutomationGraphResponse>(context, '/api/automation'),
        requestApi<HistoryResponse>(context, '/api/automation/history'),
      ]);
      const flowNodes = filterFlowNodes(graphResult.data.graph.nodes, flowId);
      const node =
        flowNodes.find(item => item.id === nodeId) ?? graphResult.data.graph.nodes.find(item => item.id === nodeId);
      if (!node) exitWithCliError(context, 'NOT_FOUND', `Nó "${nodeId}" não encontrado no fluxo "${flowId}".`);

      const latestStep = historyResult.data
        .flatMap(entry => entry.steps.map(step => ({ entryId: entry.id, timestamp: entry.timestamp, step })))
        .find(item => item.step.nodeId === nodeId);
      const payload = {
        ok: true,
        data: { flowId, node, config: findNodeConfig(node), latestExecution: latestStep ?? null },
      };
      if (context.isJson) {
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
    });
}
