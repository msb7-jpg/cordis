import { describe, expect, test } from 'bun:test';
import type { Edge, Node } from '@xyflow/react';
import {
  createEmptyCanvasHistory,
  pushCanvasSnapshot,
  redoCanvasSnapshot,
  undoCanvasSnapshot,
} from '../hooks/useCanvasHistory';

function makeNode(id: string, posX = 0): Node {
  return { id, position: { x: posX, y: 0 }, data: { label: id } };
}

function makeEdge(id: string, source: string, target: string): Edge {
  return { id, source, target };
}

describe('useCanvasHistory helpers', () => {
  test('faz push, undo e redo preservando snapshots independentes', () => {
    const initialNodes = [makeNode('n1', 10)];
    const initialEdges: Edge[] = [];
    const afterAddNodes = [makeNode('n1', 10), makeNode('n2', 200)];
    const afterAddEdges = [makeEdge('e1', 'n1', 'n2')];

    let state = createEmptyCanvasHistory();
    state = pushCanvasSnapshot(state, initialNodes, initialEdges);

    const undone = undoCanvasSnapshot(state, afterAddNodes, afterAddEdges);
    expect(undone.snapshot?.nodes).toHaveLength(1);
    expect(undone.snapshot?.edges).toHaveLength(0);
    expect(undone.state.past).toHaveLength(0);
    expect(undone.state.future).toHaveLength(1);

    const redone = redoCanvasSnapshot(undone.state, initialNodes, initialEdges);
    expect(redone.snapshot?.nodes).toHaveLength(2);
    expect(redone.snapshot?.edges).toHaveLength(1);
    expect(redone.state.past).toHaveLength(1);
    expect(redone.state.future).toHaveLength(0);
  });

  test('limpa a pilha de redo ao registrar nova mutação após undo', () => {
    let state = createEmptyCanvasHistory();
    state = pushCanvasSnapshot(state, [makeNode('a')], []);
    const undone = undoCanvasSnapshot(state, [makeNode('a'), makeNode('b')], []);
    expect(undone.state.future).toHaveLength(1);

    const branched = pushCanvasSnapshot(undone.state, [makeNode('a')], []);
    expect(branched.future).toHaveLength(0);
    expect(branched.past).toHaveLength(1);
  });

  test('retorna snapshot null quando past ou future estão vazios', () => {
    const empty = createEmptyCanvasHistory();
    expect(undoCanvasSnapshot(empty, [], []).snapshot).toBeNull();
    expect(redoCanvasSnapshot(empty, [], []).snapshot).toBeNull();
  });

  test('limita o tamanho máximo da pilha de histórico em 50 snapshots', () => {
    let state = createEmptyCanvasHistory();
    for (let index = 0; index < 65; index += 1) {
      state = pushCanvasSnapshot(state, [makeNode(`n-${index}`, index)], []);
    }
    expect(state.past).toHaveLength(50);
    expect(state.past[0]?.nodes[0]?.id).toBe('n-15');
  });
});
