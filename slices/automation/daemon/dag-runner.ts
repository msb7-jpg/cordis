/**
 * @module slices/automation/daemon/dag-runner
 * @description Motor de execução de grafos acíclicos dirigidos (DAG) com rastreamento passo a passo para playback visual.
 */

import { createLogger, type ActionCommand, type ScreenState } from '@cordis/core';
import type {
  ActionNotifyPayload,
  AutomationGraph,
  AutomationNode,
  ExecutionHistoryEntry,
  ExecutionTraceResult,
  ExecutionTraceStep,
  TriggerType,
} from '../contracts/automation-contracts';
import type { AutomationRepository } from './automation-repository';
import { evaluateConditionNode, evaluateSwitchNode } from './dag-condition-evaluator';
import { buildNodeInputSnapshot, summarizeNodeResult, truncateTraceText } from './dag-trace-helpers';
import type { ObsClient } from './obs-client';

const logger = createLogger('dag-runner');

/**
 * Callback disparado quando um nó `NOTIFY_OPERATOR` solicita exibir um toast ao operador.
 */
type NotifyOperatorHandler = (payload: ActionNotifyPayload) => void;

interface AutomationExecutionContext {
  triggerType: TriggerType;
  state: ScreenState;
  previousState?: ScreenState;
  webhookTriggerId?: string;
  flowId?: string;
}

interface ExecutionTrace {
  executed: number;
  errors: number;
  steps: ExecutionTraceStep[];
}

function resolveBackgroundLayer(source: string) {
  const trimmed = source.trim();
  if (trimmed.startsWith('#')) return { type: 'color' as const, source: trimmed };
  if (/\.(mp4|webm|mov|mkv)$/i.test(trimmed))
    return { type: 'video' as const, source: trimmed, loop: true, muted: true };
  return { type: 'image' as const, source: trimmed };
}

/**
 * Executor assíncrono de grafos acíclicos dirigidos (DAG) para automação desacoplada da projeção.
 */
export class DagRunner {
  private repository: AutomationRepository;
  private obsClient: ObsClient | null;
  private fsmDispatch: ((command: ActionCommand) => void) | null;
  private onNotify: NotifyOperatorHandler | null;
  private resolveBackgroundName: ((source: string) => string) | undefined;
  private history: ExecutionHistoryEntry[] = [];

  /**
   * Inicializa o executor DAG com repositório de grafo e clientes de destino.
   *
   * @param repository - Repositório para consulta das regras ativas.
   * @param obsClient - Cliente opcional do OBS Studio.
   * @param fsmDispatch - Despachante opcional de comandos da FSM interna.
   * @param onNotify - Emissor opcional de notificações toast ao operador via WebSocket.
   * @param resolveBackgroundName - Resolvedor opcional de nome legível de arquivo de fundo.
   */
  constructor(
    repository: AutomationRepository,
    obsClient: ObsClient | null = null,
    fsmDispatch: ((command: ActionCommand) => void) | null = null,
    onNotify: NotifyOperatorHandler | null = null,
    resolveBackgroundName?: (source: string) => string,
  ) {
    this.repository = repository;
    this.obsClient = obsClient;
    this.fsmDispatch = fsmDispatch;
    this.onNotify = onNotify;
    this.resolveBackgroundName = resolveBackgroundName;
  }

  /**
   * Retorna o histórico recente de execuções do motor DAG.
   *
   * @returns Lista de entradas de histórico de execução.
   */
  public getHistory(): ExecutionHistoryEntry[] {
    return [...this.history];
  }

  /**
   * Limpa o histórico de execuções armazenado em memória.
   */
  public clearHistory(): void {
    this.history = [];
  }

  private recordHistory(entry: Omit<ExecutionHistoryEntry, 'id' | 'timestamp'>): void {
    this.history.unshift({
      id: `exec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      ...entry,
    });
    if (this.history.length > 50) this.history.length = 50;
  }

  /**
   * Dispara a execução de automações associadas a um gatilho específico retornando o trace estruturado.
   *
   * @param triggerType - Tipo do evento acionado.
   * @param context - Contexto contendo estado da tela, webhook e filtro opcional de `flowId`.
   * @returns Trace com todas as etapas executadas para visualização passo a passo.
   */
  public async executeTrigger(
    triggerType: TriggerType,
    context: AutomationExecutionContext,
  ): Promise<ExecutionTraceResult> {
    const graph = this.repository.load();
    if (!graph.enabled || graph.nodes.length === 0) {
      this.recordHistory({
        triggerType,
        flowId: context.flowId,
        nodesExecuted: 0,
        status: 'skipped',
        details: 'Motor de automações desativado ou sem nós.',
        steps: [],
      });
      return { steps: [], executed: 0, errors: 0 };
    }

    const disabledFlowIds = new Set((graph.flows || []).filter(flow => !flow.enabled).map(flow => flow.id));
    const matchedTriggers = graph.nodes.filter(node => {
      if (node.kind !== 'TRIGGER' || !node.triggerConfig) return false;
      const nodeFlowId = node.flowId || 'default';
      if (context.flowId && nodeFlowId !== context.flowId) return false;
      if (!context.flowId && node.flowId && disabledFlowIds.has(node.flowId)) return false;
      if (node.triggerConfig.type !== triggerType) return false;
      return triggerType !== 'ON_HTTP_WEBHOOK' || node.triggerConfig.webhookTriggerId === context.webhookTriggerId;
    });

    if (matchedTriggers.length === 0) {
      this.recordHistory({
        triggerType,
        flowId: context.flowId,
        nodesExecuted: 0,
        status: 'skipped',
        details: 'Nenhum gatilho ativo correspondente.',
        steps: [],
      });
      return { steps: [], executed: 0, errors: 0 };
    }

    logger.debug({ triggerType, count: matchedTriggers.length }, 'Iniciando execução de fluxos DAG...');
    const trace: ExecutionTrace = { executed: 0, errors: 0, steps: [] };
    await Promise.allSettled(
      matchedTriggers.map(triggerNode => this.executeFromNode(triggerNode.id, graph, context, trace)),
    );

    this.recordHistory({
      triggerType,
      flowId: context.flowId,
      nodesExecuted: trace.executed,
      status: trace.errors > 0 ? 'error' : 'success',
      details:
        trace.errors > 0
          ? `${trace.executed} nó(s) executado(s), ${trace.errors} falha(s).`
          : `${trace.executed} nó(s) executado(s) com sucesso.`,
      steps: trace.steps,
    });

    return { steps: trace.steps, executed: trace.executed, errors: trace.errors };
  }

  private async executeFromNode(
    nodeId: string,
    graph: AutomationGraph,
    context: AutomationExecutionContext,
    trace: ExecutionTrace,
    viaEdgeId?: string,
  ): Promise<void> {
    const currentNode = graph.nodes.find(node => node.id === nodeId);
    if (!currentNode) return;

    const startedAtMs = Date.now();
    const startedAtIso = new Date(startedAtMs).toISOString();
    const inputSnapshot = buildNodeInputSnapshot(currentNode, context.triggerType, context.state);
    let conditionResult: boolean | null = null;
    let matchedCaseId: string | undefined;
    trace.executed += 1;

    try {
      const actionResult = await this.executeNodeAction(currentNode, context);
      conditionResult = actionResult.conditionResult;
      matchedCaseId = actionResult.matchedCaseId;
      const finishedAtMs = Date.now();
      trace.steps.push({
        nodeId: currentNode.id,
        viaEdgeId,
        kind: currentNode.kind,
        label: currentNode.label,
        status: 'success',
        conditionResult: conditionResult ?? undefined,
        durationMs: Math.max(0, finishedAtMs - startedAtMs),
        summary: summarizeNodeResult(currentNode, conditionResult, matchedCaseId),
        startedAt: startedAtIso,
        finishedAt: new Date(finishedAtMs).toISOString(),
        input: inputSnapshot,
        output: actionResult.output,
      });
    } catch (nodeError) {
      trace.errors += 1;
      const finishedAtMs = Date.now();
      const errorMessage = nodeError instanceof Error ? nodeError.message : 'Falha na execução';
      trace.steps.push({
        nodeId: currentNode.id,
        viaEdgeId,
        kind: currentNode.kind,
        label: currentNode.label,
        status: 'error',
        durationMs: Math.max(0, finishedAtMs - startedAtMs),
        summary: errorMessage,
        startedAt: startedAtIso,
        finishedAt: new Date(finishedAtMs).toISOString(),
        input: inputSnapshot,
        error: errorMessage,
      });
      logger.error({ error: nodeError, nodeId: currentNode.id, kind: currentNode.kind }, 'Falha não fatal no nó DAG');
    }

    const outgoingEdges = graph.edges.filter(edge => {
      if (edge.source !== nodeId) return false;
      if (currentNode.kind === 'CONDITION') {
        if (conditionResult === null) return false;
        return edge.conditionOutcome === 'always' || edge.conditionOutcome === String(conditionResult);
      }
      if (currentNode.kind === 'SWITCH') {
        if (!matchedCaseId) return false;
        return edge.switchCaseId === matchedCaseId || (!edge.switchCaseId && edge.conditionOutcome === 'always');
      }
      return true;
    });

    if (outgoingEdges.length > 0) {
      await Promise.allSettled(
        outgoingEdges.map(edge => this.executeFromNode(edge.target, graph, context, trace, edge.id)),
      );
    }
  }

  private async executeNodeAction(
    currentNode: AutomationNode,
    context: AutomationExecutionContext,
  ): Promise<{ conditionResult: boolean | null; matchedCaseId?: string; output: Record<string, unknown> }> {
    const evalContext = this.resolveBackgroundName ? { resolveBackgroundName: this.resolveBackgroundName } : undefined;
    if (currentNode.kind === 'CONDITION') {
      const verdict = evaluateConditionNode(currentNode, context.state, evalContext);
      return { conditionResult: verdict, output: { result: verdict } };
    }
    if (currentNode.kind === 'SWITCH') {
      const switchResult = evaluateSwitchNode(currentNode, context.state, evalContext);
      return {
        conditionResult: null,
        matchedCaseId: switchResult.matchedCaseId,
        output: {
          matchedCaseId: switchResult.matchedCaseId,
          actualValue: switchResult.actualValue,
          expectedValue: switchResult.expectedValue,
        },
      };
    }
    if (currentNode.kind === 'ACTION_OBS') {
      const output = await this.executeObsAction(currentNode);
      return { conditionResult: null, output };
    }
    if (currentNode.kind === 'ACTION_HTTP') {
      const output = await this.executeHttpAction(currentNode);
      return { conditionResult: null, output };
    }
    if (currentNode.kind === 'ACTION_FSM') {
      const output = this.executeFsmAction(currentNode);
      return { conditionResult: null, output };
    }
    if (currentNode.kind === 'ACTION_DELAY') {
      const delayMs = currentNode.actionDelayConfig?.durationMs ?? 100;
      await new Promise(resolve => setTimeout(resolve, delayMs));
      return { conditionResult: null, output: { waitedMs: delayMs } };
    }
    if (currentNode.kind === 'NOTIFY_OPERATOR') {
      return { conditionResult: null, output: this.executeNotifyAction(currentNode) };
    }
    return { conditionResult: null, output: { triggered: true, triggerType: context.triggerType } };
  }

  private async executeObsAction(node: AutomationNode): Promise<Record<string, unknown>> {
    if (!this.obsClient || !this.obsClient.getStatus().connected) {
      logger.debug('Ação OBS ignorada: OBS Studio desconectado');
      return { skipped: true, reason: 'OBS Studio desconectado' };
    }
    const config = node.actionObsConfig;
    if (!config) return { skipped: true, reason: 'Configuração OBS ausente' };
    const { requestType, ...obsParams } = config;
    const payload = Object.fromEntries(
      Object.entries(obsParams).filter(([, value]) => value !== undefined && value !== ''),
    );
    logger.info({ operation: requestType, payload }, 'Despachando comando OBS v5');
    const responseData = await this.obsClient.sendRequest(requestType, payload, 1000);
    return { sent: true, requestType, response: responseData ?? null };
  }

  private async executeHttpAction(node: AutomationNode): Promise<Record<string, unknown>> {
    const config = node.actionHttpConfig;
    if (!config) return { skipped: true, reason: 'Configuração HTTP ausente' };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.timeoutMs || 500);
    try {
      const response = await fetch(config.url, {
        method: config.method,
        headers: { 'Content-Type': 'application/json', ...(config.headers || {}) },
        body: config.body && config.method !== 'GET' ? config.body : undefined,
        signal: controller.signal,
      });
      const responseText = await response.text().catch(() => '');
      logger.debug({ status: response.status }, 'Resposta do webhook HTTP recebida');
      if (!response.ok) {
        const detail = responseText ? `: ${truncateTraceText(responseText)}` : '';
        throw new Error(`HTTP ${response.status}${detail}`);
      }
      return { status: response.status, ok: response.ok, body: responseText ? truncateTraceText(responseText) : '' };
    } finally {
      clearTimeout(timer);
    }
  }

  private executeFsmAction(node: AutomationNode): Record<string, unknown> {
    const config = node.actionFsmConfig;
    if (!this.fsmDispatch || !config) return { skipped: true, reason: 'Despachante ou configuração ausente' };
    if (config.commandType === 'TOGGLE_OUTPUT_CONTROL' && config.outputControlTarget) {
      this.fsmDispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: config.outputControlTarget });
    } else if (config.commandType === 'SET_BACKGROUND' && config.backgroundSource) {
      this.fsmDispatch({ type: 'SET_BACKGROUND', background: resolveBackgroundLayer(config.backgroundSource) });
    } else if (
      config.commandType === 'NAV_NEXT' ||
      config.commandType === 'NAV_PREV' ||
      config.commandType === 'CLEAR_SCREEN'
    ) {
      this.fsmDispatch({ type: config.commandType });
    }
    return { dispatched: true, commandType: config.commandType, target: config.outputControlTarget ?? null };
  }

  private executeNotifyAction(node: AutomationNode): Record<string, unknown> {
    const config = node.actionNotifyConfig;
    if (!config) return { skipped: true, reason: 'Configuração de notificação ausente' };
    if (!this.onNotify) return { skipped: true, reason: 'Emissor de notificações indisponível' };
    this.onNotify(config);
    return { notified: true, title: config.title, variant: config.variant, description: config.description ?? null };
  }
}
