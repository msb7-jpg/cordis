/**
 * @module slices/automation/ui/hooks/useAutomationCanvas
 * @description Headless controller para o editor visual de grafos DAG (`AutomationCanvas`) com playback passo a passo.
 */

import { useCallback, useEffect } from 'react';
import { useComputed, useSignal } from '@preact/signals-react';
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  type Edge,
  type Node,
  type OnConnect,
  type OnEdgesChange,
  type OnNodesChange,
} from '@xyflow/react';
import type { AutomationGraph, AutomationNode } from '../../contracts/automation-contracts';
import { useAsyncAction } from '@ui/core/hooks/useAsyncAction';
import type { TestTriggerResponse } from '../services/automation-service';
import {
  buildFlowEdges,
  decoratePlaybackGraph,
  resolveHandleStroke,
  toFlowNode,
} from '../utils/automation-canvas-helpers';
import { runAutomationFlowTest, saveAutomationFlow } from '../utils/canvas-actions';
import { addNodeToList, duplicateNodeInList, removeNodeAndEdges, updateNodeInList } from '../utils/canvas-mutations';
import { resolveNodesAfterDrag } from '../utils/node-collision';
import { useAutomationExecutionPlayback } from './useAutomationExecutionPlayback';
import { useCanvasHistory, useCanvasHistoryShortcuts } from './useCanvasHistory';

interface CanvasContextMenuState {
  posX: number;
  posY: number;
  nodeId?: string;
  edgeId?: string;
}

interface UseAutomationCanvasOptions {
  initialGraph: AutomationGraph;
  activeFlowId: string;
  onSaveGraph: (graph: AutomationGraph) => Promise<void>;
  onTestTrigger?: (triggerType: string) => Promise<TestTriggerResponse>;
}

/**
 * Gerencia nós, arestas, inspector lateral, menu de contexto, persistência e animação de execução do canvas DAG.
 *
 * @param options - Opções do grafo inicial, fluxo ativo e callbacks de salvamento/teste.
 * @returns Estado reativo e manipuladores para `AutomationCanvas`.
 */
export function useAutomationCanvas(options: UseAutomationCanvasOptions) {
  const { initialGraph, activeFlowId, onSaveGraph, onTestTrigger } = options;

  const initialFlowNodes = initialGraph.nodes
    .filter(node => (node.flowId || 'default') === activeFlowId)
    .map(toFlowNode);
  const initialFlowEdges = buildFlowEdges(initialGraph, new Set(initialFlowNodes.map(node => node.id)));

  const nodes = useSignal<Node[]>(initialFlowNodes);
  const edges = useSignal<Edge[]>(initialFlowEdges);
  const selectedNodeId = useSignal<string | null>(null);
  const contextMenu = useSignal<CanvasContextMenuState | null>(null);
  const playback = useAutomationExecutionPlayback();
  const canvasHistory = useCanvasHistory();
  const saveAction = useAsyncAction();
  const testAction = useAsyncAction();

  const { reset: resetHistory } = canvasHistory;

  useEffect(() => {
    const flowNodes = initialGraph.nodes.filter(node => (node.flowId || 'default') === activeFlowId).map(toFlowNode);
    nodes.value = flowNodes;
    edges.value = buildFlowEdges(initialGraph, new Set(flowNodes.map(node => node.id)));
    selectedNodeId.value = null;
    resetHistory();
  }, [initialGraph, activeFlowId, nodes, edges, selectedNodeId, resetHistory]);

  const applyUndo = useCallback(() => {
    const snapshot = canvasHistory.undo(nodes.value, edges.value);
    if (!snapshot) return;
    nodes.value = snapshot.nodes;
    edges.value = snapshot.edges;
    if (selectedNodeId.value && !snapshot.nodes.some(node => node.id === selectedNodeId.value)) {
      selectedNodeId.value = null;
    }
  }, [canvasHistory, nodes, edges, selectedNodeId]);

  const applyRedo = useCallback(() => {
    const snapshot = canvasHistory.redo(nodes.value, edges.value);
    if (!snapshot) return;
    nodes.value = snapshot.nodes;
    edges.value = snapshot.edges;
    if (selectedNodeId.value && !snapshot.nodes.some(node => node.id === selectedNodeId.value)) {
      selectedNodeId.value = null;
    }
  }, [canvasHistory, nodes, edges, selectedNodeId]);

  useCanvasHistoryShortcuts(applyUndo, applyRedo);

  useEffect(() => {
    const closeMenu = () => {
      contextMenu.value = null;
    };
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, [contextMenu]);

  const onNodesChange: OnNodesChange = useCallback(
    changes => {
      nodes.value = applyNodeChanges(changes, nodes.value);
    },
    [nodes],
  );

  const onEdgesChange: OnEdgesChange = useCallback(
    changes => {
      edges.value = applyEdgeChanges(changes, edges.value);
    },
    [edges],
  );

  const onConnect: OnConnect = useCallback(
    connection => {
      canvasHistory.pushSnapshot(nodes.value, edges.value);
      edges.value = addEdge(
        {
          ...connection,
          animated: false,
          style: { stroke: resolveHandleStroke(connection.sourceHandle), strokeWidth: 2 },
        },
        edges.value,
      );
    },
    [canvasHistory, nodes, edges],
  );

  const selectedNodeData = useComputed<AutomationNode | null>(() => {
    const found = nodes.value.find(node => node.id === selectedNodeId.value);
    return found ? (found.data as unknown as AutomationNode) : null;
  });

  const { decoratedNodes, decoratedEdges } = decoratePlaybackGraph(
    nodes.value,
    edges.value,
    playback.hasPlaybackState,
    playback.nodeStatuses,
    playback.activeEdgeIds,
    playback.completedEdges,
  );

  const updateNodeData = (nodeId: string, updater: (prev: AutomationNode) => AutomationNode) => {
    canvasHistory.pushSnapshot(nodes.value, edges.value);
    nodes.value = updateNodeInList(nodes.value, nodeId, updater);
  };

  const handleAddNode = (kind: AutomationNode['kind']) => {
    canvasHistory.pushSnapshot(nodes.value, edges.value);
    const created = addNodeToList(nodes.value, kind, activeFlowId);
    nodes.value = created.nodes;
    selectedNodeId.value = created.newId;
  };

  const handleDuplicateNode = (nodeId: string) => {
    const duplicated = duplicateNodeInList(nodes.value, nodeId, activeFlowId);
    if (!duplicated) return;
    canvasHistory.pushSnapshot(nodes.value, edges.value);
    nodes.value = duplicated.nodes;
    selectedNodeId.value = duplicated.newId;
  };

  const handleSave = async () => {
    await saveAction.run(() =>
      saveAutomationFlow({ initialGraph, activeFlowId, nodes: nodes.value, edges: edges.value, onSaveGraph }),
    );
  };

  const handleRunTest = async () => {
    if (!onTestTrigger) return;
    await testAction.run(() => runAutomationFlowTest(nodes.value, onTestTrigger, playback.startPlayback));
  };

  const handleDeleteNode = (nodeId: string) => {
    canvasHistory.pushSnapshot(nodes.value, edges.value);
    const updated = removeNodeAndEdges(nodes.value, edges.value, nodeId);
    nodes.value = updated.nodes;
    edges.value = updated.edges;
    if (selectedNodeId.value === nodeId) selectedNodeId.value = null;
  };

  return {
    nodes: decoratedNodes,
    edges: decoratedEdges,
    isPlaying: playback.isPlaying,
    isSaving: saveAction.isPending,
    isTesting: testAction.isPending,
    stopPlayback: playback.stopPlayback,
    selectedNodeData: selectedNodeData.value,
    contextMenu: contextMenu.value,
    history: {
      canUndo: canvasHistory.canUndo,
      canRedo: canvasHistory.canRedo,
      onUndo: applyUndo,
      onRedo: applyRedo,
    },
    setSelectedNodeId: (nodeId: string | null) => (selectedNodeId.value = nodeId),
    setContextMenu: (menu: CanvasContextMenuState | null) => (contextMenu.value = menu),
    onNodesChange,
    onEdgesChange,
    onConnect,
    handleNodeDragStop: (_event: unknown, dragged: Node) => {
      nodes.value = resolveNodesAfterDrag(nodes.value, dragged);
    },
    updateNodeData,
    handleAddNode,
    handleDuplicateNode,
    handleDeleteNode,
    handleDeleteEdge: (edgeId: string) => {
      canvasHistory.pushSnapshot(nodes.value, edges.value);
      edges.value = edges.value.filter(edge => edge.id !== edgeId);
    },
    handleSave,
    handleRunTest,
  };
}
