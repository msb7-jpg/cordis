/**
 * @module slices/automation/ui/hooks/useAutomationCanvas
 * @description Headless controller para o editor visual de grafos DAG (`AutomationCanvas`).
 */

import { useCallback, useEffect } from 'react';
import { useComputed, useSignal } from '@preact/signals-react';
import {
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
  type Node,
  type Edge,
  type OnNodesChange,
  type OnEdgesChange,
  type OnConnect,
} from '@xyflow/react';
import type { AutomationGraph, AutomationNode } from '../../contracts/automation-contracts';
import { validateGraphAcyclic } from '../../contracts/automation-contracts';
import {
  toFlowNode,
  resolveHandleStroke,
  buildFlowEdges,
  createNodeTemplate,
  mergeFlowIntoGraph,
} from './automation-canvas-helpers';

/**
 * Estado do menu de contexto sobre nós ou arestas do canvas DAG.
 */
interface CanvasContextMenuState {
  posX: number;
  posY: number;
  nodeId?: string;
  edgeId?: string;
}

/**
 * Opções de configuração para o controlador do canvas de automação.
 */
interface UseAutomationCanvasOptions {
  initialGraph: AutomationGraph;
  activeFlowId: string;
  onSaveGraph: (graph: AutomationGraph) => Promise<void>;
  onTestTrigger?: (triggerType: string) => Promise<string | void>;
}

/**
 * Gerencia nós, arestas, inspector lateral, menu de contexto e persistência do canvas DAG.
 *
 * @param options - Opções do grafo inicial, fluxo ativo e callbacks de salvamento/teste.
 * @returns Estado reativo e manipuladores para `AutomationCanvas`.
 */
export function useAutomationCanvas(options: UseAutomationCanvasOptions) {
  const { initialGraph, activeFlowId, onSaveGraph, onTestTrigger } = options;

  const initialFlowNodes = initialGraph.nodes
    .filter(node => (node.flowId || 'default') === activeFlowId)
    .map(toFlowNode);
  const initialNodeIds = new Set(initialFlowNodes.map(node => node.id));
  const initialFlowEdges = buildFlowEdges(initialGraph, initialNodeIds);

  const nodes = useSignal<Node[]>(initialFlowNodes);
  const edges = useSignal<Edge[]>(initialFlowEdges);
  const selectedNodeId = useSignal<string | null>(null);
  const contextMenu = useSignal<CanvasContextMenuState | null>(null);
  const saveStatus = useSignal<string | null>(null);
  const errorMessage = useSignal<string | null>(null);

  useEffect(() => {
    const flowNodes = initialGraph.nodes.filter(node => (node.flowId || 'default') === activeFlowId).map(toFlowNode);
    const nodeIds = new Set(flowNodes.map(node => node.id));
    nodes.value = flowNodes;
    edges.value = buildFlowEdges(initialGraph, nodeIds);
    selectedNodeId.value = null;
  }, [initialGraph, activeFlowId, nodes, edges, selectedNodeId]);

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
      edges.value = addEdge(
        {
          ...connection,
          animated: true,
          style: { stroke: resolveHandleStroke(connection.sourceHandle), strokeWidth: 2 },
        },
        edges.value,
      );
    },
    [edges],
  );

  const selectedNodeData = useComputed<AutomationNode | null>(() => {
    const targetId = selectedNodeId.value;
    if (!targetId) return null;
    const found = nodes.value.find(node => node.id === targetId);
    return found ? (found.data as unknown as AutomationNode) : null;
  });

  const updateNodeData = (nodeId: string, updater: (prev: AutomationNode) => AutomationNode) => {
    nodes.value = nodes.value.map(node => {
      if (node.id !== nodeId) return node;
      const updated = updater(node.data as unknown as AutomationNode);
      return { ...node, data: updated as unknown as Record<string, unknown> };
    });
  };

  const handleAddNode = (kind: AutomationNode['kind']) => {
    const newId = `node-${Date.now()}`;
    nodes.value = [...nodes.value, toFlowNode(createNodeTemplate(kind, newId, activeFlowId))];
    selectedNodeId.value = newId;
  };

  const handleDuplicateNode = (nodeId: string) => {
    const target = nodes.value.find(node => node.id === nodeId);
    if (!target) return;
    const newId = `node-${Date.now()}`;
    const data = target.data as unknown as AutomationNode;
    const cloned: AutomationNode = {
      ...data,
      id: newId,
      flowId: activeFlowId,
      label: `${data.label} (Cópia)`,
      position: { x: target.position.x + 40, y: target.position.y + 40 },
    };
    nodes.value = [...nodes.value, toFlowNode(cloned)];
    selectedNodeId.value = newId;
  };

  const handleDeleteNode = (nodeId: string) => {
    nodes.value = nodes.value.filter(node => node.id !== nodeId);
    edges.value = edges.value.filter(edge => edge.source !== nodeId && edge.target !== nodeId);
    if (selectedNodeId.value === nodeId) {
      selectedNodeId.value = null;
    }
  };

  const handleDeleteEdge = (edgeId: string) => {
    edges.value = edges.value.filter(edge => edge.id !== edgeId);
  };

  const handleSave = async () => {
    errorMessage.value = null;
    saveStatus.value = null;

    const mergedGraph = mergeFlowIntoGraph(initialGraph, activeFlowId, nodes.value, edges.value);
    const acyclicCheck = validateGraphAcyclic(mergedGraph.nodes, mergedGraph.edges);
    if (!acyclicCheck.isValid) {
      errorMessage.value = acyclicCheck.error || 'Grafo possui ciclos inválidos';
      return;
    }

    try {
      await onSaveGraph(mergedGraph);
      saveStatus.value = 'Automações salvas com sucesso!';
      setTimeout(() => {
        saveStatus.value = null;
      }, 3000);
    } catch (error) {
      errorMessage.value = error instanceof Error ? error.message : 'Falha ao salvar grafo';
    }
  };

  const handleRunTest = async () => {
    if (!onTestTrigger) return;
    errorMessage.value = null;
    try {
      const firstTrigger = nodes.value.find(node => (node.data as unknown as AutomationNode).kind === 'TRIGGER');
      const triggerType = (firstTrigger?.data as unknown as AutomationNode)?.triggerConfig?.type || 'ON_SLIDE_CHANGE';
      const message = await onTestTrigger(triggerType);
      saveStatus.value = typeof message === 'string' && message ? message : `Teste "${triggerType}" disparado!`;
      setTimeout(() => {
        saveStatus.value = null;
      }, 3500);
    } catch (error) {
      errorMessage.value = error instanceof Error ? error.message : 'Erro ao testar fluxo';
    }
  };

  return {
    nodes: nodes.value,
    edges: edges.value,
    selectedNodeData: selectedNodeData.value,
    contextMenu: contextMenu.value,
    saveStatus: saveStatus.value,
    errorMessage: errorMessage.value,
    setSelectedNodeId: (nodeId: string | null) => {
      selectedNodeId.value = nodeId;
    },
    setContextMenu: (menu: CanvasContextMenuState | null) => {
      contextMenu.value = menu;
    },
    onNodesChange,
    onEdgesChange,
    onConnect,
    updateNodeData,
    handleAddNode,
    handleDuplicateNode,
    handleDeleteNode,
    handleDeleteEdge,
    handleSave,
    handleRunTest,
  };
}
