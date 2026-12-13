/**
 * @module slices/automation/daemon/dag-runner
 * @description Motor de execução de grafos acíclicos dirigidos (DAG) para automações em tempo real.
 *
 * ## Responsabilidades:
 * - Avaliar eventos da projeção e disparar árvores de automação de forma assíncrona e não bloqueante (0ms de impacto na FSM).
 * - Executar nós de condição e ramificações concorrentes com `Promise.allSettled`.
 * - Despachar chamadas para OBS Studio WebSocket v5, requisições HTTP REST externas e comandos internos da FSM.
 */

import { createLogger, type ScreenState, type ActionCommand } from '@lumen/core';
import type { AutomationGraph, AutomationNode, TriggerType } from '../contracts/automation-contracts';
import type { ObsClient } from './obs-client';
import type { AutomationRepository } from './automation-repository';
import { evaluateConditionNode } from './dag-condition-evaluator';

const logger = createLogger('dag-runner');

/**
 * Contexto de disparo fornecido ao motor DAG quando um evento ocorre.
 */
interface AutomationExecutionContext {
  triggerType: TriggerType;
  state: ScreenState;
  previousState?: ScreenState;
  webhookTriggerId?: string;
}

/**
 * Registro de auditoria de uma execução do motor DAG em memória.
 */
interface ExecutionHistoryEntry {
  id: string;
  timestamp: number;
  triggerType: TriggerType;
  nodesExecuted: number;
  status: 'success' | 'error' | 'skipped';
  details: string;
}

interface ExecutionTrace {
  executed: number;
  errors: number;
}

/**
 * Executor assíncrono de grafos acíclicos dirigidos (DAG) para automação desacoplada da projeção.
 */
export class DagRunner {
  private repository: AutomationRepository;
  private obsClient: ObsClient | null;
  private fsmDispatch: ((command: ActionCommand) => void) | null;
  private history: ExecutionHistoryEntry[] = [];

  /**
   * Inicializa o executor DAG com repositório de grafo e clientes de destino.
   *
   * @param repository - Repositório para consulta das regras ativas.
   * @param obsClient - Cliente opcional do OBS Studio.
   * @param fsmDispatch - Despachante opcional de comandos da FSM interna.
   */
  constructor(
    repository: AutomationRepository,
    obsClient: ObsClient | null = null,
    fsmDispatch: ((command: ActionCommand) => void) | null = null,
  ) {
    this.repository = repository;
    this.obsClient = obsClient;
    this.fsmDispatch = fsmDispatch;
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
    if (this.history.length > 50) {
      this.history.length = 50;
    }
  }

  /**
   * Dispara a execução de automações associadas a um gatilho específico.
   *
   * @param triggerType - Tipo do evento acionado.
   * @param context - Contexto contendo o estado atual da tela e metadados.
   */
  public async executeTrigger(triggerType: TriggerType, context: AutomationExecutionContext): Promise<void> {
    const graph = this.repository.load();
    if (!graph.enabled || graph.nodes.length === 0) {
      this.recordHistory({
        triggerType,
        nodesExecuted: 0,
        status: 'skipped',
        details: 'Motor de automações desativado ou sem nós.',
      });
      return;
    }

    const disabledFlowIds = new Set((graph.flows || []).filter(flow => !flow.enabled).map(flow => flow.id));
    const matchedTriggers = graph.nodes.filter(node => {
      if (node.kind !== 'TRIGGER' || !node.triggerConfig) return false;
      if (node.flowId && disabledFlowIds.has(node.flowId)) return false;
      if (node.triggerConfig.type !== triggerType) return false;
      if (triggerType === 'ON_HTTP_WEBHOOK') {
        return node.triggerConfig.webhookTriggerId === context.webhookTriggerId;
      }
      return true;
    });

    if (matchedTriggers.length === 0) {
      this.recordHistory({
        triggerType,
        nodesExecuted: 0,
        status: 'skipped',
        details: 'Nenhum gatilho ativo correspondente.',
      });
      return;
    }

    logger.debug({ triggerType, count: matchedTriggers.length }, 'Iniciando execução de fluxos DAG...');

    const trace = { executed: 0, errors: 0 };
    const executionPromises = matchedTriggers.map(triggerNode =>
      this.executeFromNode(triggerNode.id, graph, context, trace),
    );

    await Promise.allSettled(executionPromises);

    this.recordHistory({
      triggerType,
      nodesExecuted: trace.executed,
      status: trace.errors > 0 ? 'error' : 'success',
      details:
        trace.errors > 0
          ? `${trace.executed} nó(s) executado(s), ${trace.errors} falha(s).`
          : `${trace.executed} nó(s) executado(s) com sucesso.`,
    });
  }

  /**
   * Executa um nó e navega recursivamente pelas suas arestas de saída.
   *
   * @param nodeId - Identificador do nó atual.
   * @param graph - Grafo completo de automação.
   * @param context - Contexto de execução.
   * @param trace - Contadores opcionais de execução e erro.
   */
  private async executeFromNode(
    nodeId: string,
    graph: AutomationGraph,
    context: AutomationExecutionContext,
    trace?: ExecutionTrace,
  ): Promise<void> {
    const currentNode = graph.nodes.find(node => node.id === nodeId);
    if (!currentNode) return;

    let conditionResult: boolean | null = null;
    if (trace) trace.executed += 1;

    try {
      conditionResult = await this.executeNodeAction(currentNode, context);
    } catch (nodeExecutionError) {
      if (trace) trace.errors += 1;
      logger.error(
        { error: nodeExecutionError, nodeId: currentNode.id, kind: currentNode.kind },
        'Falha não fatal na execução de nó DAG',
      );
    }

    const outgoingEdges = graph.edges.filter(edge => {
      if (edge.source !== nodeId) return false;
      if (currentNode.kind === 'CONDITION') {
        if (conditionResult === null) return false;
        if (edge.conditionOutcome === 'always') return true;
        return edge.conditionOutcome === String(conditionResult);
      }
      return true;
    });

    if (outgoingEdges.length > 0) {
      const childPromises = outgoingEdges.map(edge => this.executeFromNode(edge.target, graph, context, trace));
      await Promise.allSettled(childPromises);
    }
  }

  private async executeNodeAction(
    currentNode: AutomationNode,
    context: AutomationExecutionContext,
  ): Promise<boolean | null> {
    if (currentNode.kind === 'CONDITION') {
      return evaluateConditionNode(currentNode, context.state);
    }
    if (currentNode.kind === 'ACTION_OBS') {
      await this.executeObsAction(currentNode);
    } else if (currentNode.kind === 'ACTION_HTTP') {
      await this.executeHttpAction(currentNode);
    } else if (currentNode.kind === 'ACTION_FSM') {
      this.executeFsmAction(currentNode);
    } else if (currentNode.kind === 'ACTION_DELAY') {
      const delayMs = currentNode.actionDelayConfig?.durationMs ?? 100;
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
    return null;
  }

  private async executeObsAction(node: AutomationNode): Promise<void> {
    if (!this.obsClient || !this.obsClient.getStatus().connected) {
      logger.debug('Ação OBS ignorada: OBS Studio desconectado');
      return;
    }

    const config = node.actionObsConfig;
    if (!config) return;

    const requestPayload: Record<string, unknown> = {};
    if (config.sceneName) requestPayload.sceneName = config.sceneName;
    if (config.sceneItemId !== undefined) requestPayload.sceneItemId = config.sceneItemId;
    if (config.sceneItemEnabled !== undefined) requestPayload.sceneItemEnabled = config.sceneItemEnabled;
    if (config.inputName) requestPayload.inputName = config.inputName;
    if (config.inputMuted !== undefined) requestPayload.inputMuted = config.inputMuted;

    logger.info({ operation: config.requestType, payload: requestPayload }, 'Despachando comando OBS v5');
    await this.obsClient.sendRequest(config.requestType, requestPayload, 1000);
  }

  private async executeHttpAction(node: AutomationNode): Promise<void> {
    const config = node.actionHttpConfig;
    if (!config) return;

    const timeout = config.timeoutMs || 500;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);

    try {
      logger.info({ url: config.url, method: config.method }, 'Disparando webhook HTTP externo');
      const response = await fetch(config.url, {
        method: config.method,
        headers: {
          'Content-Type': 'application/json',
          ...(config.headers || {}),
        },
        body: config.body && config.method !== 'GET' ? config.body : undefined,
        signal: controller.signal,
      });

      logger.debug({ status: response.status }, 'Resposta do webhook HTTP recebida');
    } finally {
      clearTimeout(timer);
    }
  }

  private executeFsmAction(node: AutomationNode): void {
    if (!this.fsmDispatch) return;

    const config = node.actionFsmConfig;
    if (!config) return;

    if (config.commandType === 'TOGGLE_OUTPUT_CONTROL' && config.outputControlTarget) {
      this.fsmDispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: config.outputControlTarget });
    } else if (config.commandType === 'NAV_NEXT') {
      this.fsmDispatch({ type: 'NAV_NEXT' });
    } else if (config.commandType === 'NAV_PREV') {
      this.fsmDispatch({ type: 'NAV_PREV' });
    } else if (config.commandType === 'CLEAR_SCREEN') {
      this.fsmDispatch({ type: 'CLEAR_SCREEN' });
    }
  }
}
