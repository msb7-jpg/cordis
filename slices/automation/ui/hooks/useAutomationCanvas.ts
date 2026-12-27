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
import { validateGraphAcyclic } from '../../contracts/automation-contracts';
import { toast } from '@ui/components/ui/sonner';
import { useAsyncAction } from '@ui/core/hooks/useAsyncAction';
import type { TestTriggerResponse } from '../services/automation-service';
import {
  buildFlowEdges,
  confirmDeleteCanvasNode,
  createNodeTemplate,
  decoratePlaybackGraph,
  mergeFlowIntoGraph,
  resolveHandleStroke,
  toFlowNode,
} from './automation-canvas-helpers';
import { formatCompactError } from './automation-error-formatter';
import { resolveFreeNodePosition, resolveNodesAfterDrag } from './node-collision';
import { useAutomationExecutionPlayback } from './useAutomationExecutionPlayback';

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
  const saveAction = useAsyncAction();
  const testAction = useAsyncAction();

  useEffect(() => {
    const flowNodes = initialGraph.nodes.filter(node => (node.flowId || 'default') === activeFlowId).map(toFlowNode);
    nodes.value = flowNodes;
    edges.value = buildFlowEdges(initialGraph, new Set(flowNodes.map(node => node.id)));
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
          animated: false,
          style: { stroke: resolveHandleStroke(connection.sourceHandle), strokeWidth: 2 },
        },
        edges.value,
      );
    },
    [edges],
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
    nodes.value = nodes.value.map(node =>
      node.id !== nodeId
        ? node
        : { ...node, data: updater(node.data as unknown as AutomationNode) as unknown as Record<string, unknown> },
    );
  };

  const handleAddNode = (kind: AutomationNode['kind']) => {
    const newId = `node-${Date.now()}`;
    const tpl = createNodeTemplate(kind, newId, activeFlowId);
    nodes.value = [
      ...nodes.value,
      toFlowNode({ ...tpl, position: resolveFreeNodePosition(tpl.position, nodes.value) }),
    ];
    selectedNodeId.value = newId;
  };

  const handleDuplicateNode = (nodeId: string) => {
    const target = nodes.value.find(node => node.id === nodeId);
    if (!target) return;
    const newId = `node-${Date.now()}`;
    const data = target.data as unknown as AutomationNode;
    const pos = resolveFreeNodePosition({ x: target.position.x + 40, y: target.position.y + 40 }, nodes.value);
    nodes.value = [
      ...nodes.value,
      toFlowNode({ ...data, id: newId, flowId: activeFlowId, label: `${data.label} (Cópia)`, position: pos }),
    ];
    selectedNodeId.value = newId;
  };

  const handleSave = async () => {
    const mergedGraph = mergeFlowIntoGraph(initialGraph, activeFlowId, nodes.value, edges.value);
    const acyclicCheck = validateGraphAcyclic(mergedGraph.nodes, mergedGraph.edges);
    if (!acyclicCheck.isValid) {
      toast.error('Grafo inválido', { description: acyclicCheck.error || 'Grafo possui ciclos inválidos' });
      return;
    }
    await saveAction.run(async () => {
      try {
        await onSaveGraph(mergedGraph);
        toast.success('Automações salvas', { description: 'As regras foram atualizadas no daemon.' });
      } catch (error) {
        const description = formatCompactError(error, 'Falha ao salvar grafo.', nodes.value);
        toast.error('Falha ao salvar', { description });
      }
    });
  };

  const handleRunTest = async () => {
    if (!onTestTrigger) return;
    await testAction.run(async () => {
      try {
        const firstTrigger = nodes.value.find(node => (node.data as unknown as AutomationNode).kind === 'TRIGGER');
        const triggerType = (firstTrigger?.data as unknown as AutomationNode)?.triggerConfig?.type || 'ON_SLIDE_CHANGE';
        const result = await onTestTrigger(triggerType);
        playback.startPlayback(result.steps);
        toast.success('Automação Disparada', {
          description: result.message || `${result.steps.length} etapas executadas com sucesso.`,
        });
      } catch (error) {
        toast.error('Falha na Automação', { description: formatCompactError(error, 'Erro ao testar fluxo.') });
      }
    });
  };

  const handleDeleteNode = async (nodeId: string) => {
    if (!(await confirmDeleteCanvasNode(nodes.value, nodeId))) return;
    nodes.value = nodes.value.filter(node => node.id !== nodeId);
    edges.value = edges.value.filter(edge => edge.source !== nodeId && edge.target !== nodeId);
    if (selectedNodeId.value === nodeId) selectedNodeId.value = null;
    toast.info('Nó removido', { description: 'Salve o fluxo para persistir a alteração.' });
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
    handleDeleteNode: (nodeId: string) => void handleDeleteNode(nodeId),
    handleDeleteEdge: (edgeId: string) => (edges.value = edges.value.filter(edge => edge.id !== edgeId)),
    handleSave,
    handleRunTest,
  };
}
