/**
 * @module slices/automation/contracts/dag-validator
 * @description Validador DFS de 3 cores para garantir aciclicidade em grafos de automação DAG.
 */

import type { AutomationEdge, AutomationNode } from './automation-contracts';

/**
 * Validador de aciclicidade (DAG) utilizando Busca em Profundidade (DFS).
 *
 * @param nodes - Lista de nós do grafo.
 * @param edges - Lista de arestas direcionadas entre os nós.
 * @returns Objeto com booleano indicando validade e mensagem descritiva caso haja ciclo.
 */
export function validateGraphAcyclic(
  nodes: AutomationNode[],
  edges: AutomationEdge[],
): { isValid: boolean; error?: string } {
  const nodeIds = new Set(nodes.map(node => node.id));
  const adjacency = new Map<string, string[]>();

  for (const nodeId of nodeIds) {
    adjacency.set(nodeId, []);
  }

  for (const edge of edges) {
    if (!nodeIds.has(edge.source)) {
      return { isValid: false, error: `Aresta aponta para nó de origem inexistente: ${edge.source}` };
    }
    if (!nodeIds.has(edge.target)) {
      return { isValid: false, error: `Aresta aponta para nó de destino inexistente: ${edge.target}` };
    }
    if (edge.source === edge.target) {
      return { isValid: false, error: `Auto-dependência detectada no nó: ${edge.source}` };
    }
    adjacency.get(edge.source)?.push(edge.target);
  }

  // 0 = não visitado, 1 = visitando na pilha atual, 2 = visitado e concluído
  const visitState = new Map<string, number>();
  for (const nodeId of nodeIds) {
    visitState.set(nodeId, 0);
  }

  function hasCycle(currentId: string): boolean {
    visitState.set(currentId, 1);
    for (const neighborId of adjacency.get(currentId) || []) {
      const neighborState = visitState.get(neighborId) || 0;
      if (neighborState === 1 || (neighborState === 0 && hasCycle(neighborId))) {
        return true;
      }
    }
    visitState.set(currentId, 2);
    return false;
  }

  for (const nodeId of nodeIds) {
    if ((visitState.get(nodeId) || 0) === 0 && hasCycle(nodeId)) {
      return { isValid: false, error: `Ciclo detectado no grafo contendo o nó: ${nodeId}` };
    }
  }

  return validateMultiTriggerConvergence(nodes, adjacency);
}

const MERGE_NODE_KIND = 'MERGE' as const;
const TRIGGER_NODE_KIND = 'TRIGGER' as const;

function collectReachableMergeNodes(
  startId: string,
  nodeById: Map<string, AutomationNode>,
  adjacency: Map<string, string[]>,
): Set<string> {
  const visited = new Set<string>();
  const merges = new Set<string>();
  const stack = [startId];
  while (stack.length > 0) {
    const currentId = stack.pop();
    if (!currentId || visited.has(currentId)) continue;
    visited.add(currentId);
    const currentNode = nodeById.get(currentId);
    if (currentNode?.kind === MERGE_NODE_KIND) {
      merges.add(currentId);
    }
    for (const nextId of adjacency.get(currentId) || []) {
      if (!visited.has(nextId)) stack.push(nextId);
    }
  }
  return merges;
}

/**
 * Exige que múltiplos gatilhos no mesmo fluxo (`flowId`) convirjam explícitamente em um nó `MERGE` (`Unir / OR`).
 *
 * @param nodes - Lista completa de nós do grafo.
 * @param adjacency - Mapa de adjacência direcionado.
 * @returns Resultado de validação com erro descritivo quando houver divergência.
 */
function validateMultiTriggerConvergence(
  nodes: AutomationNode[],
  adjacency: Map<string, string[]>,
): { isValid: boolean; error?: string } {
  const nodeById = new Map(nodes.map(node => [node.id, node]));
  const triggersByFlow = new Map<string, AutomationNode[]>();
  for (const node of nodes) {
    if (node.kind !== TRIGGER_NODE_KIND) continue;
    const flowKey = node.flowId || 'default';
    const list = triggersByFlow.get(flowKey) ?? [];
    list.push(node);
    triggersByFlow.set(flowKey, list);
  }

  for (const triggers of triggersByFlow.values()) {
    if (triggers.length <= 1) continue;
    let commonMerges: Set<string> | null = null;
    for (const trigger of triggers) {
      const reachable = collectReachableMergeNodes(trigger.id, nodeById, adjacency);
      if (commonMerges === null) {
        commonMerges = reachable;
      } else {
        const previous: string[] = Array.from(commonMerges);
        commonMerges = new Set(previous.filter(mergeId => reachable.has(mergeId)));
      }
    }
    if (!commonMerges || commonMerges.size === 0) {
      return {
        isValid: false,
        error: 'Múltiplos gatilhos no mesmo fluxo exigem um nó "Unir (OR)" conectando os gatilhos.',
      };
    }
  }

  return { isValid: true };
}
