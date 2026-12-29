/**
 * @module slices/automation/ui/hooks/useCanvasHistory
 * @description Pilha limitada de snapshots para Undo/Redo no editor visual de automações DAG.
 */

import { useCallback, useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import type { Edge, Node } from '@xyflow/react';

const MAX_HISTORY_ENTRIES = 50;
const EDITABLE_TAGS = new Set<string>(['INPUT', 'TEXTAREA']);
const HISTORY_KEY = { UNDO: 'z', REDO: 'y' } as const;

/** Snapshot imutável dos nós e arestas do fluxo ativo. */
export interface CanvasSnapshot {
  nodes: Node[];
  edges: Edge[];
}

/** Estado da pilha de histórico de edição do canvas. */
export interface CanvasHistoryState {
  past: CanvasSnapshot[];
  future: CanvasSnapshot[];
}

function cloneSnapshot(nodes: Node[], edges: Edge[]): CanvasSnapshot {
  return {
    nodes: nodes.map(node => ({ ...node, position: { ...node.position }, data: { ...node.data } })),
    edges: edges.map(edge => ({ ...edge })),
  };
}

/**
 * Cria um estado inicial vazio de histórico.
 *
 * @returns Pilhas `past` e `future` vazias.
 */
export function createEmptyCanvasHistory(): CanvasHistoryState {
  return { past: [], future: [] };
}

/**
 * Empilha um snapshot antes de uma mutação, limpando a pilha de redo.
 *
 * @param state - Estado atual da pilha de histórico.
 * @param nodes - Nós antes da mutação.
 * @param edges - Arestas antes da mutação.
 * @returns Novo estado de histórico.
 */
export function pushCanvasSnapshot(state: CanvasHistoryState, nodes: Node[], edges: Edge[]): CanvasHistoryState {
  const nextPast = [...state.past, cloneSnapshot(nodes, edges)];
  if (nextPast.length > MAX_HISTORY_ENTRIES) {
    nextPast.splice(0, nextPast.length - MAX_HISTORY_ENTRIES);
  }
  return { past: nextPast, future: [] };
}

/**
 * Desfaz a última alteração retornando o snapshot anterior e a nova pilha.
 *
 * @param state - Estado atual da pilha de histórico.
 * @param currentNodes - Nós atuais do canvas.
 * @param currentEdges - Arestas atuais do canvas.
 * @returns Novo estado de histórico e snapshot anterior (ou `null`).
 */
export function undoCanvasSnapshot(
  state: CanvasHistoryState,
  currentNodes: Node[],
  currentEdges: Edge[],
): { state: CanvasHistoryState; snapshot: CanvasSnapshot | null } {
  const previous = state.past[state.past.length - 1];
  if (!previous) return { state, snapshot: null };
  return {
    state: {
      past: state.past.slice(0, -1),
      future: [cloneSnapshot(currentNodes, currentEdges), ...state.future].slice(0, MAX_HISTORY_ENTRIES),
    },
    snapshot: cloneSnapshot(previous.nodes, previous.edges),
  };
}

/**
 * Refaz a alteração desfeita mais recente retornando o próximo snapshot e a nova pilha.
 *
 * @param state - Estado atual da pilha de histórico.
 * @param currentNodes - Nós atuais do canvas.
 * @param currentEdges - Arestas atuais do canvas.
 * @returns Novo estado de histórico e próximo snapshot (ou `null`).
 */
export function redoCanvasSnapshot(
  state: CanvasHistoryState,
  currentNodes: Node[],
  currentEdges: Edge[],
): { state: CanvasHistoryState; snapshot: CanvasSnapshot | null } {
  const next = state.future[0];
  if (!next) return { state, snapshot: null };
  return {
    state: {
      past: [...state.past, cloneSnapshot(currentNodes, currentEdges)].slice(-MAX_HISTORY_ENTRIES),
      future: state.future.slice(1),
    },
    snapshot: cloneSnapshot(next.nodes, next.edges),
  };
}

/**
 * Registra atalhos globais `Ctrl/Cmd+Z` e `Ctrl/Cmd+Shift+Z` / `Ctrl/Cmd+Y` fora de campos de texto.
 *
 * @param onUndo - Callback para desfazer.
 * @param onRedo - Callback para refazer.
 */
export function useCanvasHistoryShortcuts(onUndo: () => void, onRedo: () => void): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const target = event.target as HTMLElement | null;
      if (target && (EDITABLE_TAGS.has(target.tagName) || target.isContentEditable)) return;
      const key: string = event.key.toLowerCase();
      if (key === HISTORY_KEY.UNDO && !event.shiftKey) {
        event.preventDefault();
        onUndo();
      } else if ((key === HISTORY_KEY.UNDO && event.shiftKey) || key === HISTORY_KEY.REDO) {
        event.preventDefault();
        onRedo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onUndo, onRedo]);
}

/**
 * Hook de gerenciamento de Undo/Redo para `useAutomationCanvas` usando Preact Signals.
 *
 * @returns Métodos `pushSnapshot`, `undo`, `redo`, `reset` e flags `canUndo` / `canRedo`.
 */
export function useCanvasHistory() {
  const history = useSignal<CanvasHistoryState>(createEmptyCanvasHistory());

  const pushSnapshot = useCallback(
    (nodes: Node[], edges: Edge[]) => {
      history.value = pushCanvasSnapshot(history.value, nodes, edges);
    },
    [history],
  );

  const undo = useCallback(
    (currentNodes: Node[], currentEdges: Edge[]): CanvasSnapshot | null => {
      const result = undoCanvasSnapshot(history.value, currentNodes, currentEdges);
      history.value = result.state;
      return result.snapshot;
    },
    [history],
  );

  const redo = useCallback(
    (currentNodes: Node[], currentEdges: Edge[]): CanvasSnapshot | null => {
      const result = redoCanvasSnapshot(history.value, currentNodes, currentEdges);
      history.value = result.state;
      return result.snapshot;
    },
    [history],
  );

  const reset = useCallback(() => {
    if (history.value.past.length === 0 && history.value.future.length === 0) return;
    history.value = createEmptyCanvasHistory();
  }, [history]);

  return {
    canUndo: history.value.past.length > 0,
    canRedo: history.value.future.length > 0,
    pushSnapshot,
    undo,
    redo,
    reset,
  };
}
