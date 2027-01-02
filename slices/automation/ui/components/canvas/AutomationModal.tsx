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
import { AutomationHistoryPanel } from '../history/AutomationHistoryPanel';
import { LumikitConnectionModal } from '../integrations/LumikitConnectionModal';
import { ObsConnectionModal } from '../integrations/ObsConnectionModal';
import { useAutomationModal } from '../../hooks/useAutomationModal';

/**
 * Propriedades do modal de automações e integrações DAG.
 */
interface AutomationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function resolveIndicatorStatus(connected: boolean, configured: boolean): 'online' | 'offline' | 'unconfigured' {
  if (connected) return 'online';
  return configured ? 'offline' : 'unconfigured';
}

function AutomationModalHeaderActions(props: {
  activeTab: 'EDITOR' | 'HISTORY';
  isDrawerOpen: boolean;
  activeFlowName: string;
  historyCount: number;
  onToggleDrawer: () => void;
  onSelectEditor: () => void;
  onSelectHistory: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      {props.activeTab === 'EDITOR' && (
        <Button
          variant={props.isDrawerOpen ? 'subtle' : 'ghost'}
          size="sm"
          onClick={props.onToggleDrawer}
          data-testid="toggle-flows-drawer-btn"
          title="Alternar painel de fluxos"
        >
          <Layers className="h-3.5 w-3.5" />
          <span className="max-w-36 truncate">{props.activeFlowName}</span>
        </Button>
      )}
      <SegmentedControl size="sm" tone="recessed">
        <SegmentedControlItem size="sm" active={props.activeTab === 'EDITOR'} onClick={props.onSelectEditor}>
          <Workflow className="h-3.5 w-3.5" />
          <span>Editor</span>
        </SegmentedControlItem>
        <SegmentedControlItem size="sm" active={props.activeTab === 'HISTORY'} onClick={props.onSelectHistory}>
          <History className="h-3.5 w-3.5" />
          <span>Histórico</span>
          <Badge variant="secondary" size="xs">
            {props.historyCount}
          </Badge>
        </SegmentedControlItem>
      </SegmentedControl>
    </div>
  );
}

/**
 * Diálogo modal minimalista para automações DAG com painel retrátil de fluxos e histórico.
 */
export function AutomationModal({ isOpen, onClose }: AutomationModalProps) {
  const isFlowsDrawerOpen = useSignal(false);
  const modal = useAutomationModal(isOpen);
  const { graph, obsConnected, obsStatus, lumikitStatus, activeTab, activeFlowId, flows, history } = modal;
  const activeFlow = flows.find(flow => flow.id === activeFlowId) ?? flows[0];
  const defaultHost: string = 'localhost';
  const obsConfigured =
    graph.obsConnection.autoReconnect || graph.obsConnection.host !== defaultHost || graph.obsConnection.port !== 4455;
  const lumikitConfigured = graph.lumikitConnection.host !== defaultHost || graph.lumikitConnection.port !== 5000;

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose} size="2xl" height="fixed-xl" testId="automation-modal">
        <ModalHeader
          icon={<Cpu className="h-4 w-4" />}
          title="Automações"
          onClose={onClose}
          actions={
            <AutomationModalHeaderActions
              activeTab={activeTab}
              isDrawerOpen={isFlowsDrawerOpen.value}
              activeFlowName={activeFlow?.name ?? 'Fluxos'}
              historyCount={history.length}
              onToggleDrawer={() => (isFlowsDrawerOpen.value = !isFlowsDrawerOpen.value)}
              onSelectEditor={() => modal.setActiveTab('EDITOR')}
              onSelectHistory={() => {
                modal.setActiveTab('HISTORY');
                modal.loadHistory();
              }}
            />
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
                onSelectFlow={modal.setActiveFlowId}
                onCreateFlow={() => void modal.handleCreateFlow()}
                onToggleFlow={flowId => void modal.handleToggleFlow(flowId)}
                onDeleteFlow={flowId => void modal.handleDeleteFlow(flowId)}
              />

              <div className="relative flex-1 min-w-0">
                {modal.loading ? (
                  <EmptyState title="Carregando regras de automação..." className="h-full" />
                ) : (
                  <AutomationCanvas
                    initialGraph={graph}
                    activeFlowId={activeFlowId}
                    obsConnected={obsConnected}
                    obsStatus={resolveIndicatorStatus(obsConnected, obsConfigured)}
                    obsPort={obsStatus.port}
                    lumikit={{
                      connected: lumikitStatus.connected,
                      status: resolveIndicatorStatus(lumikitStatus.connected, lumikitConfigured),
                      port: lumikitStatus.port,
                      onOpenConfig: () => modal.setIsLumikitConfigOpen(true),
                    }}
                    onOpenObsConfig={() => modal.setIsObsConfigOpen(true)}
                    onSaveGraph={modal.handleSaveGraph}
                    onTestTrigger={modal.handleTestTrigger}
                  />
                )}
              </div>
            </>
          ) : (
            <AutomationHistoryPanel
              history={history}
              graph={graph}
              onRefresh={modal.loadHistory}
              onClear={() => void modal.handleClearHistory()}
            />
          )}
        </div>
      </Modal>
      <ObsConnectionModal
        isOpen={isOpen && modal.isObsConfigOpen}
        initialConfig={graph.obsConnection}
        status={obsStatus}
        onClose={() => modal.setIsObsConfigOpen(false)}
        onSaveConfig={modal.handleSaveObsConfig}
      />
      <LumikitConnectionModal
        isOpen={isOpen && modal.isLumikitConfigOpen}
        initialConfig={graph.lumikitConnection}
        status={lumikitStatus}
        onClose={() => modal.setIsLumikitConfigOpen(false)}
        onSaveConfig={modal.handleSaveLumikitConfig}
      />
    </>
  );
}
