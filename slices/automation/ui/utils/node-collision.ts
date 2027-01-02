/**
 * @module slices/automation/ui/hooks/node-collision
 * @description Utilitário puro de detecção e resolução de colisões entre cards no canvas ReactFlow DAG.
 */

import type { Node, XYPosition } from '@xyflow/react';

const DEFAULT_NODE_WIDTH = 224;
const DEFAULT_NODE_HEIGHT = 112;
const NODE_COLLISION_GAP = 24;
const SEARCH_STEP_X = 32;
const SEARCH_STEP_Y = 32;
const MAX_SEARCH_RING = 20;

interface NodeRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function getNodeSize(node?: Node): { width: number; height: number } {
  const width = node?.measured?.width ?? node?.width ?? DEFAULT_NODE_WIDTH;
  const height = node?.measured?.height ?? node?.height ?? DEFAULT_NODE_HEIGHT;
  return { width, height };
}

function buildPaddedRect(pos: XYPosition, size: { width: number; height: number }): NodeRect {
  const halfGap = NODE_COLLISION_GAP / 2;
  return {
    left: pos.x - halfGap,
    top: pos.y - halfGap,
    right: pos.x + size.width + halfGap,
    bottom: pos.y + size.height + halfGap,
  };
}

function rectsOverlap(first: NodeRect, second: NodeRect): boolean {
  return (
    first.left < second.right && first.right > second.left && first.top < second.bottom && first.bottom > second.top
  );
}

function collidesWithAny(candidateRect: NodeRect, obstacles: NodeRect[]): boolean {
  return obstacles.some(obstacle => rectsOverlap(candidateRect, obstacle));
}

/**
 * Encontra a posição livre mais próxima sem sobrepor outros nós do canvas.
 *
 * @param desiredPosition - Posição desejada ao criar, duplicar ou soltar o card.
 * @param allNodes - Lista completa de nós atualmente no canvas.
 * @param movedNodeId - ID do nó movido (ignorado na checagem contra si mesmo).
 * @returns Posição ajustada sem colisão.
 */
export function resolveFreeNodePosition(
  desiredPosition: XYPosition,
  allNodes: Node[],
  movedNodeId?: string,
): XYPosition {
  const movedNode = movedNodeId ? allNodes.find(node => node.id === movedNodeId) : undefined;
  const movedSize = getNodeSize(movedNode);
  const obstacles = allNodes
    .filter(node => node.id !== movedNodeId)
    .map(node => buildPaddedRect(node.position, getNodeSize(node)));

  if (!collidesWithAny(buildPaddedRect(desiredPosition, movedSize), obstacles)) {
    return desiredPosition;
  }

  let bestPosition: XYPosition | null = null;
  let bestDistanceSq = Number.POSITIVE_INFINITY;

  for (let ring = 1; ring <= MAX_SEARCH_RING; ring += 1) {
    for (let stepX = -ring; stepX <= ring; stepX += 1) {
      for (let stepY = -ring; stepY <= ring; stepY += 1) {
        if (Math.abs(stepX) !== ring && Math.abs(stepY) !== ring) continue;
        const candidate: XYPosition = {
          x: Math.round(desiredPosition.x + stepX * SEARCH_STEP_X),
          y: Math.round(desiredPosition.y + stepY * SEARCH_STEP_Y),
        };
        if (collidesWithAny(buildPaddedRect(candidate, movedSize), obstacles)) continue;
        const distanceSq = stepX * stepX + stepY * stepY;
        if (distanceSq < bestDistanceSq) {
          bestDistanceSq = distanceSq;
          bestPosition = candidate;
        }
      }
    }
    if (bestPosition) return bestPosition;
  }

  return {
    x: desiredPosition.x + movedSize.width + NODE_COLLISION_GAP,
    y: desiredPosition.y,
  };
}

/**
 * Reposiciona um nó recém-solto caso esteja sobrepondo outro card do canvas.
 *
 * @param allNodes - Nós atuais do canvas.
 * @param dragged - Nó que acabou de ser solto pelo usuário.
 * @returns Nova lista de nós (ou a mesma referência quando não há colisão).
 */
export function resolveNodesAfterDrag(allNodes: Node[], dragged: Node): Node[] {
  const pos = resolveFreeNodePosition(dragged.position, allNodes, dragged.id);
  if (pos.x === dragged.position.x && pos.y === dragged.position.y) return allNodes;
  return allNodes.map(node => (node.id === dragged.id ? { ...node, position: pos } : node));
}
