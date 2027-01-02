/**
 * @module slices/automation/ui/hooks/canvas-mutations
 * @description Transformações puras de nós e arestas para o editor de automações DAG.
 */

import type { Edge, Node } from '@xyflow/react';
import type { AutomationNode } from '../../contracts/automation-contracts';
import { createNodeTemplate, toFlowNode } from './automation-canvas-helpers';
import { resolveFreeNodePosition } from './node-collision';

/**
 * Atualiza os dados de um nó específico mantendo os demais inalterados.
 *
 * @param nodes - Lista atual de nós do canvas.
 * @param nodeId - Identificador do nó a atualizar.
 * @param updater - Função pura de transformação dos dados do nó.
 * @returns Nova lista de nós.
 */
export function updateNodeInList(
  nodes: Node[],
  nodeId: string,
  updater: (prev: AutomationNode) => AutomationNode,
): Node[] {
  return nodes.map(node =>
    node.id !== nodeId
      ? node
      : { ...node, data: updater(node.data as unknown as AutomationNode) as unknown as Record<string, unknown> },
  );
}

/**
 * Adiciona um novo nó posicionado em espaço livre do canvas.
 *
 * @param nodes - Lista atual de nós do canvas.
 * @param kind - Tipo do novo nó.
 * @param activeFlowId - Identificador do fluxo ativo.
 * @returns Nova lista de nós e ID criado.
 */
export function addNodeToList(
  nodes: Node[],
  kind: AutomationNode['kind'],
  activeFlowId: string,
): { nodes: Node[]; newId: string } {
  const newId = `node-${Date.now()}`;
  const template = createNodeTemplate(kind, newId, activeFlowId);
  return {
    newId,
    nodes: [...nodes, toFlowNode({ ...template, position: resolveFreeNodePosition(template.position, nodes) })],
  };
}

/**
 * Duplica um nó existente deslocando-o para a posição livre mais próxima.
 *
 * @param nodes - Lista atual de nós do canvas.
 * @param nodeId - Identificador do nó de origem.
 * @param activeFlowId - Identificador do fluxo ativo.
 * @returns Nova lista de nós e ID criado, ou `null` se o nó não existir.
 */
export function duplicateNodeInList(
  nodes: Node[],
  nodeId: string,
  activeFlowId: string,
): { nodes: Node[]; newId: string } | null {
  const target = nodes.find(node => node.id === nodeId);
  if (!target) return null;
  const newId = `node-${Date.now()}`;
  const data = target.data as unknown as AutomationNode;
  const pos = resolveFreeNodePosition({ x: target.position.x + 40, y: target.position.y + 40 }, nodes);
  return {
    newId,
    nodes: [
      ...nodes,
      toFlowNode({ ...data, id: newId, flowId: activeFlowId, label: `${data.label} (Cópia)`, position: pos }),
    ],
  };
}

/**
 * Remove um nó e todas as arestas conectadas a ele.
 *
 * @param nodes - Lista atual de nós.
 * @param edges - Lista atual de arestas.
 * @param nodeId - Identificador do nó a remover.
 * @returns Novas listas de nós e arestas.
 */
export function removeNodeAndEdges(nodes: Node[], edges: Edge[], nodeId: string): { nodes: Node[]; edges: Edge[] } {
  return {
    nodes: nodes.filter(node => node.id !== nodeId),
    edges: edges.filter(edge => edge.source !== nodeId && edge.target !== nodeId),
  };
}
