/**
 * @module slices/automation/ui/hooks/automation-canvas-helpers
 * @description Funções puras auxiliares de conversão e templates de nós para o canvas ReactFlow DAG.
 */

import type { Edge, Node } from '@xyflow/react';
import type { AutomationGraph, AutomationNode } from '../../contracts/automation-contracts';

/**
 * Identificadores de handles de saída para nós condicionais no canvas DAG.
 */
const SOURCE_HANDLE = {
  TRUE: 'true',
  FALSE: 'false',
} as const;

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
  return '#38bdf8';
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
      animated: true,
      style: {
        stroke: resolveHandleStroke(edge.conditionOutcome),
        strokeWidth: 2,
      },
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
      label: 'Verificar Louvor',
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
  const currentFlowNodes: AutomationNode[] = flowNodes.map(node => ({
    ...(node.data as unknown as AutomationNode),
    flowId: activeFlowId,
    position: node.position,
  }));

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
