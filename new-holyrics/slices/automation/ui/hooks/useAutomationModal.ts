/**
 * @module slices/automation/ui/hooks/useAutomationModal
 * @description Headless controller para o modal de automações DAG (`AutomationModal`).
 */

import { useCallback, useEffect } from 'react';
import { useComputed, useSignal } from '@preact/signals-react';
import type { AutomationFlow, AutomationGraph } from '../../contracts/automation-contracts';
import { DEFAULT_AUTOMATION_GRAPH } from '../../contracts/automation-contracts';

const ESCAPE_KEY = 'Escape' as const;

/**
 * Entrada de histórico de execução exibida na aba de histórico de automações.
 */
export interface ExecutionHistoryItem {
  id: string;
  timestamp: number;
  triggerType: string;
  nodesExecuted: number;
  status: 'success' | 'error' | 'skipped';
  details: string;
}

/**
 * Gerencia carregamento de grafo, fluxos múltiplos, histórico e atalho Escape para `AutomationModal`.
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

  const flows = useComputed<AutomationFlow[]>(() => {
    const currentFlows = graph.value.flows;
    if (currentFlows && currentFlows.length > 0) return currentFlows;
    return [{ id: 'default', name: 'Fluxo Principal', enabled: true }];
  });

  const loadHistory = useCallback(() => {
    fetch('/api/automation/history')
      .then(res => res.json())
      .then((json: { ok: boolean; data?: ExecutionHistoryItem[] }) => {
        if (json.ok && Array.isArray(json.data)) {
          history.value = json.data;
        }
      })
      .catch(() => {
        history.value = [];
      });
  }, [history]);

  useEffect(() => {
    if (!isOpen) return;

    loading.value = true;
    fetch('/api/automation')
      .then(res => res.json())
      .then((json: { ok: boolean; data?: { graph: AutomationGraph; obsStatus: { connected: boolean } } }) => {
        if (json.ok && json.data) {
          graph.value = json.data.graph;
          obsConnected.value = json.data.obsStatus.connected;
          activeFlowId.value = json.data.graph.flows?.[0]?.id || 'default';
        }
      })
      .catch(() => {
        // Mantém estado atual caso daemon esteja offline
      })
      .finally(() => {
        loading.value = false;
      });

    loadHistory();
  }, [isOpen, graph, obsConnected, loading, activeFlowId, loadHistory]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === ESCAPE_KEY) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleSaveGraph = async (updatedGraph: AutomationGraph) => {
    const withFlows: AutomationGraph = {
      ...updatedGraph,
      flows: updatedGraph.flows && updatedGraph.flows.length > 0 ? updatedGraph.flows : flows.value,
    };
    const res = await fetch('/api/automation', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(withFlows),
    });

    if (!res.ok) {
      const err = (await res.json()) as { error?: string };
      throw new Error(err.error || 'Erro ao salvar automações');
    }

    graph.value = withFlows;
  };

  const handleCreateFlow = async () => {
    const name = window.prompt('Nome do novo fluxo de automação:');
    if (!name?.trim()) return;
    const newFlow: AutomationFlow = {
      id: `flow-${Date.now()}`,
      name: name.trim(),
      enabled: true,
    };
    const nextGraph: AutomationGraph = { ...graph.value, flows: [...flows.value, newFlow] };
    graph.value = nextGraph;
    activeFlowId.value = newFlow.id;
    await handleSaveGraph(nextGraph);
  };

  const handleToggleFlow = async (flowId: string) => {
    const nextFlows = flows.value.map(flow => (flow.id === flowId ? { ...flow, enabled: !flow.enabled } : flow));
    const nextGraph: AutomationGraph = { ...graph.value, flows: nextFlows };
    graph.value = nextGraph;
    await handleSaveGraph(nextGraph);
  };

  const handleDeleteFlow = async (flowId: string) => {
    if (flows.value.length <= 1) return;
    const nextFlows = flows.value.filter(flow => flow.id !== flowId);
    const nextNodes = graph.value.nodes.filter(node => (node.flowId || 'default') !== flowId);
    const nextNodeIds = new Set(nextNodes.map(node => node.id));
    const nextEdges = graph.value.edges.filter(edge => nextNodeIds.has(edge.source) && nextNodeIds.has(edge.target));
    const nextGraph: AutomationGraph = {
      ...graph.value,
      flows: nextFlows,
      nodes: nextNodes,
      edges: nextEdges,
    };
    graph.value = nextGraph;
    activeFlowId.value = nextFlows[0]?.id ?? 'default';
    await handleSaveGraph(nextGraph);
  };

  const handleTestTrigger = async (triggerType: string): Promise<string> => {
    const res = await fetch('/api/automation/test-trigger', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ triggerType }),
    });
    const json = (await res.json()) as { ok: boolean; message?: string; history?: ExecutionHistoryItem[] };
    if (json.history) {
      history.value = json.history;
    } else {
      loadHistory();
    }
    return json.message || `Gatilho ${triggerType} testado!`;
  };

  const handleClearHistory = async () => {
    await fetch('/api/automation/history', { method: 'DELETE' });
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
