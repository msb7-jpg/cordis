/**
 * @module slices/automation/ui/components/AutomationModal
 * @description Modal de automações DAG com drawer retrátil de fluxos, editor interativo e histórico de execuções.
 */

import { useSignal } from '@preact/signals-react';
import { Cpu, History, Layers, Workflow } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { EmptyState } from '@ui/components/ui/empty-state';
import { Modal, ModalHeader } from '@ui/components/ui/modal';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { AutomationCanvas } from './AutomationCanvas';
import { AutomationFlowsDrawer } from './AutomationFlowsDrawer';
import { AutomationHistoryPanel } from './AutomationHistoryPanel';
import { LumikitConnectionModal } from './LumikitConnectionModal';
import { ObsConnectionModal } from './ObsConnectionModal';
import { useAutomationModal } from '../hooks/useAutomationModal';

/**
 * Propriedades do modal de automações e integrações DAG.
 */
interface AutomationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Diálogo modal minimalista para automações DAG com painel retrátil de fluxos e histórico.
 */
export function AutomationModal({ isOpen, onClose }: AutomationModalProps) {
  const isFlowsDrawerOpen = useSignal(false);
  const {
    graph,
    obsConnected,
    obsStatus,
    lumikitStatus,
    isObsConfigOpen,
    isLumikitConfigOpen,
    setIsObsConfigOpen,
    setIsLumikitConfigOpen,
    loading,
    activeTab,
    setActiveTab,
    activeFlowId,
    setActiveFlowId,
    flows,
    history,
    loadHistory,
    handleSaveGraph,
    handleSaveObsConfig,
    handleSaveLumikitConfig,
    handleCreateFlow,
    handleToggleFlow,
    handleDeleteFlow,
    handleTestTrigger,
    handleClearHistory,
  } = useAutomationModal(isOpen, onClose);

  const defaultHost: string = 'localhost';
  const activeFlow = flows.find(flow => flow.id === activeFlowId) ?? flows[0];
  const obsConfigured =
    graph.obsConnection.autoReconnect || graph.obsConnection.host !== defaultHost || graph.obsConnection.port !== 4455;
  const lumikitConfigured = graph.lumikitConnection.host !== defaultHost || graph.lumikitConnection.port !== 5000;
  const obsIndicatorStatus = obsConnected ? 'online' : obsConfigured ? 'offline' : 'unconfigured';
  const lumikitIndicatorStatus = lumikitStatus.connected ? 'online' : lumikitConfigured ? 'offline' : 'unconfigured';

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose} size="2xl" height="fixed-xl" testId="automation-modal">
        <ModalHeader
          icon={<Cpu className="h-4 w-4" />}
          title="Automações"
          onClose={onClose}
          actions={
            <div className="flex items-center gap-2">
              {activeTab === 'EDITOR' && (
                <Button
                  variant={isFlowsDrawerOpen.value ? 'subtle' : 'ghost'}
                  size="sm"
                  onClick={() => {
                    isFlowsDrawerOpen.value = !isFlowsDrawerOpen.value;
                  }}
                  data-testid="toggle-flows-drawer-btn"
                  title="Alternar painel de fluxos"
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span className="max-w-36 truncate">{activeFlow?.name ?? 'Fluxos'}</span>
                </Button>
              )}
              <SegmentedControl size="sm" tone="recessed">
                <SegmentedControlItem size="sm" active={activeTab === 'EDITOR'} onClick={() => setActiveTab('EDITOR')}>
                  <Workflow className="h-3.5 w-3.5" />
                  <span>Editor</span>
                </SegmentedControlItem>
                <SegmentedControlItem
                  size="sm"
                  active={activeTab === 'HISTORY'}
                  onClick={() => {
                    setActiveTab('HISTORY');
                    loadHistory();
                  }}
                >
                  <History className="h-3.5 w-3.5" />
                  <span>Histórico</span>
                  <Badge variant="secondary" size="xs">
                    {history.length}
                  </Badge>
                </SegmentedControlItem>
              </SegmentedControl>
            </div>
          }
        />

        <div className="relative flex flex-1 min-h-0 overflow-hidden">
          {activeTab === 'EDITOR' ? (
            <>
              <AutomationFlowsDrawer
                isOpen={isFlowsDrawerOpen.value}
                flows={flows}
                activeFlowId={activeFlowId}
                history={history}
                onClose={() => {
                  isFlowsDrawerOpen.value = false;
                }}
                onSelectFlow={setActiveFlowId}
                onCreateFlow={() => void handleCreateFlow()}
                onToggleFlow={flowId => void handleToggleFlow(flowId)}
                onDeleteFlow={flowId => void handleDeleteFlow(flowId)}
              />

              <div className="relative flex-1 min-w-0">
                {loading ? (
                  <EmptyState title="Carregando regras de automação..." className="h-full" />
                ) : (
                  <AutomationCanvas
                    initialGraph={graph}
                    activeFlowId={activeFlowId}
                    obsConnected={obsConnected}
                    obsStatus={obsIndicatorStatus}
                    obsPort={obsStatus.port}
                    lumikit={{
                      connected: lumikitStatus.connected,
                      status: lumikitIndicatorStatus,
                      port: lumikitStatus.port,
                      onOpenConfig: () => setIsLumikitConfigOpen(true),
                    }}
                    onOpenObsConfig={() => setIsObsConfigOpen(true)}
                    onSaveGraph={handleSaveGraph}
                    onTestTrigger={handleTestTrigger}
                  />
                )}
              </div>
            </>
          ) : (
            <AutomationHistoryPanel
              history={history}
              graph={graph}
              onRefresh={loadHistory}
              onClear={() => void handleClearHistory()}
            />
          )}
        </div>
      </Modal>
      <ObsConnectionModal
        isOpen={isOpen && isObsConfigOpen}
        initialConfig={graph.obsConnection}
        status={obsStatus}
        onClose={() => setIsObsConfigOpen(false)}
        onSaveConfig={handleSaveObsConfig}
      />
      <LumikitConnectionModal
        isOpen={isOpen && isLumikitConfigOpen}
        initialConfig={graph.lumikitConnection}
        status={lumikitStatus}
        onClose={() => setIsLumikitConfigOpen(false)}
        onSaveConfig={handleSaveLumikitConfig}
      />
    </>
  );
}
