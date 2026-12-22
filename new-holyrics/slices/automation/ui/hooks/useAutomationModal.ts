/**
 * @module slices/automation/ui/hooks/useAutomationModal
 * @description Headless controller para o modal de automações DAG (`AutomationModal`).
 */

import { useCallback, useEffect } from 'react';
import { useComputed, useSignal } from '@preact/signals-react';
import { dialogStore, promptDialog } from '@ui/core/dialog/dialog-store';
import type { AutomationFlow, AutomationGraph } from '../../contracts/automation-contracts';
import { DEFAULT_AUTOMATION_GRAPH } from '../../contracts/automation-contracts';
import { automationService, type ExecutionHistoryItem, type TestTriggerResponse } from '../services/automation-service';

const ESCAPE_KEY = 'Escape' as const;

function resolveFlows(currentGraph: AutomationGraph): AutomationFlow[] {
  return currentGraph.flows && currentGraph.flows.length > 0
    ? currentGraph.flows
    : [{ id: 'default', name: 'Fluxo Principal', enabled: true }];
}

/**
 * Gerencia carregamento de grafo, fluxos múltiplos sem closure stale, histórico e atalho Escape.
 *
 * @param isOpen - Indica se o modal de automações está aberto.
 * @param onClose - Callback para fechar o modal.
 * @returns Estado reativo e manipuladores para `AutomationModal`.
 */
export function useAutomationModal(isOpen: boolean, onClose: () => void) {
  const graph = useSignal<AutomationGraph>(DEFAULT_AUTOMATION_GRAPH);
  const obsConnected = useSignal(false);
  const loading = useSignal(false);
  const activeTab = useSignal<'EDITOR' | 'HISTORY'>('EDITOR');
  const activeFlowId = useSignal<string>('default');
  const history = useSignal<ExecutionHistoryItem[]>([]);

  const flows = useComputed<AutomationFlow[]>(() => resolveFlows(graph.value));

  const loadHistory = useCallback(() => {
    void automationService
      .getHistory()
      .then(items => {
        history.value = items;
      })
      .catch(() => {
        history.value = [];
      });
  }, [history]);

  useEffect(() => {
    if (!isOpen) return;
    loading.value = true;
    void automationService
      .loadState()
      .then(payload => {
        graph.value = payload.graph;
        obsConnected.value = payload.obsStatus.connected;
        activeFlowId.value = resolveFlows(payload.graph)[0]?.id ?? 'default';
      })
      .catch(() => undefined)
      .finally(() => {
        loading.value = false;
      });
    loadHistory();
  }, [isOpen, graph, obsConnected, loading, activeFlowId, loadHistory]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === ESCAPE_KEY && !dialogStore.isOpen()) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleSaveGraph = async (updatedGraph: AutomationGraph) => {
    const withFlows: AutomationGraph = {
      ...updatedGraph,
      flows: resolveFlows(updatedGraph.flows?.length ? updatedGraph : graph.value),
    };
    const saved = await automationService.saveGraph(withFlows);
    graph.value = saved;
  };

  const handleCreateFlow = async () => {
    const name = await promptDialog({
      title: 'Novo Fluxo de Automação',
      label: 'Nome do fluxo',
      placeholder: 'Ex: Culto de Domingo',
      confirmLabel: 'Criar Fluxo',
    });
    if (!name?.trim()) return;
    const newFlow: AutomationFlow = { id: `flow-${Date.now()}`, name: name.trim(), enabled: true };
    const latest = graph.value;
    const nextGraph: AutomationGraph = { ...latest, flows: [...resolveFlows(latest), newFlow] };
    graph.value = nextGraph;
    activeFlowId.value = newFlow.id;
    await handleSaveGraph(nextGraph);
  };

  const handleToggleFlow = async (flowId: string) => {
    const latest = graph.value;
    const nextFlows = resolveFlows(latest).map(flow =>
      flow.id === flowId ? { ...flow, enabled: !flow.enabled } : flow,
    );
    const nextGraph: AutomationGraph = { ...latest, flows: nextFlows };
    graph.value = nextGraph;
    await handleSaveGraph(nextGraph);
  };

  const handleDeleteFlow = async (flowId: string) => {
    const latest = graph.value;
    const currentFlows = resolveFlows(latest);
    if (currentFlows.length <= 1) return;
    const nextFlows = currentFlows.filter(flow => flow.id !== flowId);
    const nextNodes = latest.nodes.filter(node => (node.flowId || 'default') !== flowId);
    const nextNodeIds = new Set(nextNodes.map(node => node.id));
    const nextEdges = latest.edges.filter(edge => nextNodeIds.has(edge.source) && nextNodeIds.has(edge.target));
    const nextGraph: AutomationGraph = { ...latest, flows: nextFlows, nodes: nextNodes, edges: nextEdges };
    graph.value = nextGraph;
    activeFlowId.value = nextFlows[0]?.id ?? 'default';
    await handleSaveGraph(nextGraph);
  };

  const handleTestTrigger = async (triggerType: string): Promise<TestTriggerResponse> => {
    const result = await automationService.testTrigger(triggerType, activeFlowId.value);
    if (result.history.length > 0) history.value = result.history;
    else loadHistory();
    return result;
  };

  const handleClearHistory = async () => {
    await automationService.clearHistory();
    history.value = [];
  };

  return {
    graph: graph.value,
    obsConnected: obsConnected.value,
    loading: loading.value,
    activeTab: activeTab.value,
    setActiveTab: (tab: 'EDITOR' | 'HISTORY') => {
      activeTab.value = tab;
    },
    activeFlowId: activeFlowId.value,
    setActiveFlowId: (flowId: string) => {
      activeFlowId.value = flowId;
    },
    flows: flows.value,
    history: history.value,
    loadHistory,
    handleSaveGraph,
    handleCreateFlow,
    handleToggleFlow,
    handleDeleteFlow,
    handleTestTrigger,
    handleClearHistory,
  };
}
