/**
 * @module slices/automation/ui/__tests__/node-collision.test
 * @description Testes unitários do resolvedor de colisão entre cards no canvas de automação.
 */

import { describe, expect, it } from 'bun:test';
import type { Node } from '@xyflow/react';
import { resolveFreeNodePosition } from '../utils/node-collision';

function makeNode(id: string, xPos: number, yPos: number, width = 220, height = 110): Node {
  return {
    id,
    position: { x: xPos, y: yPos },
    measured: { width, height },
    data: {},
  };
}

describe('resolveFreeNodePosition', () => {
  it('mantém a posição original quando não há colisão', () => {
    const existing = [makeNode('a', 0, 0)];
    expect(resolveFreeNodePosition({ x: 400, y: 200 }, existing)).toEqual({ x: 400, y: 200 });
  });

  it('desloca o card para o espaço livre mais próximo ao soltar em cima de outro', () => {
    const existing = [makeNode('a', 280, 150), makeNode('b', 280, 150)];
    const resolved = resolveFreeNodePosition({ x: 280, y: 150 }, existing, 'b');
    const overlapsA =
      resolved.x < 280 + 220 && resolved.x + 220 > 280 && resolved.y < 150 + 110 && resolved.y + 110 > 150;
    expect(overlapsA).toBe(false);
  });

  it('ignora o próprio nó quando não há outros obstáculos próximos', () => {
    const existing = [makeNode('self', 100, 100)];
    expect(resolveFreeNodePosition({ x: 110, y: 105 }, existing, 'self')).toEqual({ x: 110, y: 105 });
  });
});
