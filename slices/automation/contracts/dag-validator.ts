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

  return { isValid: true };
}
