/**
 * @module slices/automation/ui/hooks/automation-canvas-helpers
 * @description Funções puras auxiliares de conversão, templates e visualização de execução para o canvas ReactFlow DAG.
 */

import type { Edge, Node } from '@xyflow/react';
import { confirmDialog } from '@ui/core/dialog/dialog-store';
import type { AutomationGraph, AutomationNode } from '../../contracts/automation-contracts';
import type { NodeExecutionState } from './useAutomationExecutionPlayback';

const SOURCE_HANDLE = { TRUE: 'true', FALSE: 'false' } as const;

/**
 * Converte um nó de domínio `AutomationNode` em nó do ReactFlow.
 *
 * @param node - Nó de automação do contrato.
 * @returns Nó formatado para o ReactFlow.
 */
export function toFlowNode(node: AutomationNode): Node {
  return {
    id: node.id,
    type: node.kind === 'TRIGGER' ? 'triggerNode' : node.kind === 'CONDITION' ? 'conditionNode' : 'actionNode',
    position: node.position,
    data: node as unknown as Record<string, unknown>,
  };
}

/**
 * Resolve a cor da aresta conforme o handle de saída condicional.
 *
 * @param sourceHandle - Identificador do handle de origem.
 * @returns Código hexadecimal de cor da aresta.
 */
export function resolveHandleStroke(sourceHandle: string | null | undefined): string {
  if (sourceHandle === SOURCE_HANDLE.TRUE) return '#34d399';
  if (sourceHandle === SOURCE_HANDLE.FALSE) return '#f43f5e';
  return '#e4e4e7';
}

/**
 * Converte as arestas de um grafo de automação filtradas para um conjunto de nós ativos.
 *
 * @param graph - Grafo completo de automações.
 * @param nodeIds - Conjunto de IDs dos nós pertencentes ao fluxo ativo.
 * @returns Lista de arestas formatadas para o ReactFlow.
 */
export function buildFlowEdges(graph: AutomationGraph, nodeIds: ReadonlySet<string>): Edge[] {
  return graph.edges
    .filter(edge => nodeIds.has(edge.source) && nodeIds.has(edge.target))
    .map(edge => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle: edge.conditionOutcome !== 'always' ? edge.conditionOutcome : undefined,
      animated: false,
      style: { stroke: resolveHandleStroke(edge.conditionOutcome), strokeWidth: 2 },
    }));
}

/**
 * Cria um nó padrão preenchido conforme o tipo escolhido na barra de ferramentas.
 *
 * @param kind - Categoria do nó a ser criado.
 * @param newId - Identificador único gerado para o novo nó.
 * @param activeFlowId - Identificador do fluxo lógico atual.
 * @returns Novo nó pronto para inclusão no grafo.
 */
export function createNodeTemplate(kind: AutomationNode['kind'], newId: string, activeFlowId: string): AutomationNode {
  if (kind === 'TRIGGER') {
    return {
      id: newId,
      flowId: activeFlowId,
      kind: 'TRIGGER',
      label: 'Troca de Slide',
      position: { x: 80, y: 150 },
      triggerConfig: { type: 'ON_SLIDE_CHANGE' },
    };
  }
  if (kind === 'CONDITION') {
    return {
      id: newId,
      flowId: activeFlowId,
      kind: 'CONDITION',
      label: 'Verificar Modo',
      position: { x: 280, y: 150 },
      conditionConfig: { field: 'mode', operator: 'equals', value: 'SONG' },
    };
  }
  if (kind === 'ACTION_OBS') {
    return {
      id: newId,
      flowId: activeFlowId,
      kind: 'ACTION_OBS',
      label: 'Trocar Cena OBS',
      position: { x: 500, y: 120 },
      actionObsConfig: { requestType: 'SetCurrentProgramScene', sceneName: 'Cena Louvor' },
    };
  }
  if (kind === 'ACTION_FSM') {
    return {
      id: newId,
      flowId: activeFlowId,
      kind: 'ACTION_FSM',
      label: 'Ação Projeção',
      position: { x: 500, y: 200 },
      actionFsmConfig: { commandType: 'TOGGLE_OUTPUT_CONTROL', outputControlTarget: 'clearText' },
    };
  }
  if (kind === 'ACTION_DELAY') {
    return {
      id: newId,
      flowId: activeFlowId,
      kind: 'ACTION_DELAY',
      label: 'Aguardar (Delay)',
      position: { x: 420, y: 260 },
      actionDelayConfig: { durationMs: 500 },
    };
  }
  if (kind === 'NOTIFY_OPERATOR') {
    return {
      id: newId,
      flowId: activeFlowId,
      kind: 'NOTIFY_OPERATOR',
      label: 'Notificar Operador',
      position: { x: 500, y: 260 },
      actionNotifyConfig: { title: 'Alerta de Automação', description: '', variant: 'info' },
    };
  }
  return {
    id: newId,
    flowId: activeFlowId,
    kind: 'ACTION_HTTP',
    label: 'Webhook DMX',
    position: { x: 500, y: 220 },
    actionHttpConfig: { url: 'http://localhost:8080/api/scene', method: 'POST', timeoutMs: 500 },
  };
}

/**
 * Mescla os nós e arestas editados do fluxo ativo com os demais fluxos do grafo.
 *
 * @param initialGraph - Grafo completo original.
 * @param activeFlowId - Identificador do fluxo atualmente editado.
 * @param flowNodes - Nós atuais do ReactFlow no fluxo ativo.
 * @param flowEdges - Arestas atuais do ReactFlow no fluxo ativo.
 * @returns Grafo completo mesclado pronto para validação e persistência.
 */
export function mergeFlowIntoGraph(
  initialGraph: AutomationGraph,
  activeFlowId: string,
  flowNodes: Node[],
  flowEdges: Edge[],
): AutomationGraph {
  const currentFlowNodes: AutomationNode[] = flowNodes.map(node => {
    const raw = { ...(node.data as unknown as Record<string, unknown>) };
    delete raw.execState;
    return { ...(raw as unknown as AutomationNode), flowId: activeFlowId, position: node.position };
  });

  const currentFlowEdges = flowEdges.map(edge => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    conditionOutcome: (edge.sourceHandle === SOURCE_HANDLE.TRUE
      ? 'true'
      : edge.sourceHandle === SOURCE_HANDLE.FALSE
        ? 'false'
        : 'always') as 'true' | 'false' | 'always',
  }));

  const otherNodes = initialGraph.nodes.filter(node => (node.flowId || 'default') !== activeFlowId);
  const otherNodeIds = new Set(otherNodes.map(node => node.id));
  const otherEdges = initialGraph.edges.filter(edge => otherNodeIds.has(edge.source) && otherNodeIds.has(edge.target));

  return {
    ...initialGraph,
    nodes: [...otherNodes, ...currentFlowNodes],
    edges: [...otherEdges, ...currentFlowEdges],
  };
}

/**
 * Decora nós e arestas com o estado visual da simulação passo a passo (n8n / Power Automate).
 *
 * @param nodes - Nós atuais do ReactFlow.
 * @param edges - Arestas atuais do ReactFlow.
 * @param hasPlayback - Se há uma simulação ativa ou recém-executada.
 * @param nodeStatuses - Mapa de status por `nodeId`.
 * @param activeEdgeIds - Arestas em travessia neste instante.
 * @param completedEdges - Arestas já concluídas (`success` ou `error`).
 * @returns Nós e arestas decorados para renderização no canvas.
 */
export function decoratePlaybackGraph(
  nodes: Node[],
  edges: Edge[],
  hasPlayback: boolean,
  nodeStatuses: Record<string, NodeExecutionState>,
  activeEdgeIds: string[],
  completedEdges: Record<string, 'success' | 'error'>,
): { decoratedNodes: Node[]; decoratedEdges: Edge[] } {
  if (!hasPlayback) return { decoratedNodes: nodes, decoratedEdges: edges };
  const activeSet = new Set(activeEdgeIds);

  const decoratedNodes = nodes.map(node => ({
    ...node,
    data: { ...node.data, execState: nodeStatuses[node.id] },
  }));

  const decoratedEdges = edges.map(edge => {
    const isActive = activeSet.has(edge.id);
    const completed = completedEdges[edge.id];
    if (isActive) {
      return { ...edge, animated: true, style: { stroke: '#ffffff', strokeWidth: 3 } };
    }
    if (completed === 'error') {
      return { ...edge, animated: false, style: { stroke: '#f43f5e', strokeWidth: 2.5 } };
    }
    if (completed === 'success') {
      return { ...edge, animated: true, style: { stroke: '#34d399', strokeWidth: 2.5 } };
    }
    return { ...edge, animated: false, style: { stroke: '#52525b', strokeWidth: 1.5, opacity: 0.4 } };
  });

  return { decoratedNodes, decoratedEdges };
}

/**
 * Solicita confirmação do operador antes de remover um nó do canvas DAG.
 *
 * @param nodes - Nós atuais do canvas.
 * @param nodeId - Identificador do nó selecionado para remoção.
 * @returns Verdadeiro quando o operador confirma a exclusão.
 */
export async function confirmDeleteCanvasNode(nodes: Node[], nodeId: string): Promise<boolean> {
  const target = nodes.find(node => node.id === nodeId);
  const label = (target?.data as unknown as AutomationNode | undefined)?.label ?? 'este nó';
  return confirmDialog({
    title: 'Excluir Nó',
    description: `Deseja excluir "${label}" e suas conexões?`,
    confirmLabel: 'Excluir',
    destructive: true,
  });
}

/**
 * Converte erros brutos (incluindo arrays JSON de validação Zod) em mensagem curta para toasts.
 *
 * @param error - Exceção capturada ao salvar ou testar o grafo.
 * @param fallback - Texto padrão caso o erro não possua mensagem legível.
 * @returns Descrição concisa pronta para exibição no HUD de notificação.
 */
export function formatCompactError(error: unknown, fallback: string): string {
  const raw = error instanceof Error ? error.message.trim() : '';
  if (!raw) return fallback;
  if (raw.startsWith('[')) {
    try {
      const parsed = JSON.parse(raw) as Array<{ path?: Array<string | number>; message?: string }>;
      const first = parsed[0];
      if (first?.message) {
        const location = first.path && first.path.length > 0 ? ` (${first.path.join('.')})` : '';
        return `Validação falhou${location}: ${first.message}`;
      }
    } catch {
      return fallback;
    }
  }
  return raw.length > 160 ? `${raw.slice(0, 157)}...` : raw;
}
