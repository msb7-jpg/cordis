/**
 * @module slices/automation/ui/hooks/useAutomationModal
 * @description Headless controller para o modal de automações DAG (`AutomationModal`).
 */

import { useCallback, useEffect } from 'react';
import { useComputed, useSignal } from '@preact/signals-react';
import { confirmDialog, dialogStore, promptDialog } from '@ui/core/dialog/dialog-store';
import { toast } from '@ui/components/ui/sonner';
import type {
  AutomationFlow,
  AutomationGraph,
  LumikitConnectionConfig,
  ObsConnectionConfig,
} from '../../contracts/automation-contracts';
import { DEFAULT_AUTOMATION_GRAPH } from '../../contracts/automation-contracts';
import {
  automationService,
  type ExecutionHistoryItem,
  type LumikitStatusPayload,
  type ObsStatusPayload,
  type TestTriggerResponse,
} from '../services/automation-service';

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
  const obsStatus = useSignal<ObsStatusPayload>({ connected: false, host: 'localhost', port: 4455 });
  const lumikitStatus = useSignal<LumikitStatusPayload>({ connected: false, host: 'localhost', port: 5000 });
  const isObsConfigOpen = useSignal(false);
  const isLumikitConfigOpen = useSignal(false);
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
        toast.error('Falha ao carregar histórico de automações.');
      });
  }, [history]);

  useEffect(() => {
    if (!isOpen) return;
    loading.value = true;
    void automationService
      .loadState()
      .then(payload => {
        graph.value = payload.graph;
        obsStatus.value = payload.obsStatus;
        if (payload.lumikitStatus) lumikitStatus.value = payload.lumikitStatus;
        activeFlowId.value = resolveFlows(payload.graph)[0]?.id ?? 'default';
      })
      .catch(() => undefined)
      .finally(() => {
        loading.value = false;
      });
    loadHistory();
  }, [isOpen, graph, obsStatus, lumikitStatus, loading, activeFlowId, loadHistory]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === ESCAPE_KEY && !dialogStore.isOpen() && !isObsConfigOpen.value && !isLumikitConfigOpen.value)
        onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isObsConfigOpen, isLumikitConfigOpen, onClose]);

  const handleSaveGraph = async (updatedGraph: AutomationGraph) => {
    const withFlows: AutomationGraph = {
      ...updatedGraph,
      flows: resolveFlows(updatedGraph.flows?.length ? updatedGraph : graph.value),
    };
    const saved = await automationService.saveGraph(withFlows);
    graph.value = saved;
  };

  const handleSaveObsConfig = async (nextObsConfig: ObsConnectionConfig) => {
    const nextGraph: AutomationGraph = { ...graph.value, obsConnection: nextObsConfig };
    await handleSaveGraph(nextGraph);
    obsStatus.value = await automationService.reconnectObs();
    toast.info(obsStatus.value.connected ? 'OBS Studio conectado.' : 'Configuração OBS salva (desconectado).');
  };

  const handleSaveLumikitConfig = async (nextLumikitConfig: LumikitConnectionConfig) => {
    const nextGraph: AutomationGraph = { ...graph.value, lumikitConnection: nextLumikitConfig };
    await handleSaveGraph(nextGraph);
    lumikitStatus.value = await automationService.reconnectLumikit();
    toast.info(
      lumikitStatus.value.connected ? 'Lumikit SHOW conectado.' : 'Configuração Lumikit salva (desconectado).',
    );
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
    toast.success(`Fluxo "${newFlow.name}" criado.`);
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
    toast.info('Fluxo excluído.');
  };

  const handleTestTrigger = async (triggerType: string): Promise<TestTriggerResponse> => {
    const result = await automationService.testTrigger(triggerType, activeFlowId.value);
    if (result.history.length > 0) history.value = result.history;
    else loadHistory();
    return result;
  };

  const handleClearHistory = async () => {
    const confirmed = await confirmDialog({
      title: 'Limpar Histórico de Execuções',
      description: 'Deseja limpar todo o histórico de execuções das automações?',
      confirmLabel: 'Limpar Histórico',
      destructive: true,
    });
    if (!confirmed) return;
    await automationService.clearHistory();
    history.value = [];
    toast.info('Histórico de execuções limpo.');
  };

  return {
    graph: graph.value,
    obsConnected: obsStatus.value.connected,
    obsStatus: obsStatus.value,
    lumikitStatus: lumikitStatus.value,
    isObsConfigOpen: isObsConfigOpen.value,
    isLumikitConfigOpen: isLumikitConfigOpen.value,
    setIsObsConfigOpen: (open: boolean) => {
      isObsConfigOpen.value = open;
    },
    setIsLumikitConfigOpen: (open: boolean) => {
      isLumikitConfigOpen.value = open;
    },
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
    handleSaveObsConfig,
    handleSaveLumikitConfig,
    handleCreateFlow,
    handleToggleFlow,
    handleDeleteFlow,
    handleTestTrigger,
    handleClearHistory,
  };
}
