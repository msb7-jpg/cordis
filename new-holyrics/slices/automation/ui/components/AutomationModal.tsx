/**
 * @module slices/automation/ui/components/AutomationModal
 * @description Modal de automações DAG com múltiplas regras/fluxos, editor interativo e histórico de execuções.
 */

import { useSignal } from '@preact/signals-react';
import { Cpu, Plus, Trash2, History, Workflow } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Checkbox } from '@ui/components/ui/checkbox';
import { EmptyState } from '@ui/components/ui/empty-state';
import { Label } from '@ui/components/ui/label';
import { ListItem } from '@ui/components/ui/list-item';
import { Modal, ModalHeader } from '@ui/components/ui/modal';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Surface } from '@ui/components/ui/surface';
import { AutomationCanvas } from './AutomationCanvas';
import { AutomationHistoryPanel } from './AutomationHistoryPanel';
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
 * Diálogo modal padronizado no Design System Slate Pro Studio para automações DAG e histórico.
 */
export function AutomationModal({ isOpen, onClose }: AutomationModalProps) {
  const confirmDeleteFlowId = useSignal<string | null>(null);
  const {
    graph,
    obsConnected,
    obsStatus,
    isObsConfigOpen,
    setIsObsConfigOpen,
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
    handleCreateFlow,
    handleToggleFlow,
    handleDeleteFlow,
    handleTestTrigger,
    handleClearHistory,
  } = useAutomationModal(isOpen, onClose);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="2xl" height="fixed-xl" testId="automation-modal">
      <ModalHeader
        icon={<Cpu className="h-4 w-4" strokeWidth={1.75} />}
        title="Automações & Integrações"
        description="Regras visuais integradas com OBS Studio, webhooks HTTP e projeção"
        onClose={onClose}
        actions={
          <SegmentedControl tone="recessed">
            <SegmentedControlItem active={activeTab === 'EDITOR'} onClick={() => setActiveTab('EDITOR')}>
              <Workflow className="h-3.5 w-3.5" />
              <span>Editor de Fluxos</span>
            </SegmentedControlItem>
            <SegmentedControlItem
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
        }
      />

      <div className="flex flex-1 min-h-0 overflow-hidden">
        {activeTab === 'EDITOR' ? (
          <>
            <Surface
              as="aside"
              tone="canvas"
              border="right"
              padding="sm"
              gap="sm"
              textSize="xs"
              className="flex w-56 shrink-0 flex-col"
            >
              <Surface border="bottom" padding="b-sm" className="flex items-center justify-between">
                <Label size="2xs" tone="muted" uppercase>
                  Regras / Fluxos ({flows.length})
                </Label>
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={() => void handleCreateFlow()}
                  title="Novo Fluxo de Automação"
                >
                  <Plus className="h-3 w-3" />
                  Novo
                </Button>
              </Surface>

              <div className="flex flex-1 flex-col gap-1 overflow-y-auto" role="list">
                {flows.map(flow => (
                  <ListItem
                    key={flow.id}
                    role="listitem"
                    size="md"
                    active={flow.id === activeFlowId}
                    onSelect={() => setActiveFlowId(flow.id)}
                    selectTitle={flow.name}
                    leading={
                      <Checkbox
                        size="sm"
                        checked={flow.enabled}
                        onChange={() => void handleToggleFlow(flow.id)}
                        aria-label={flow.enabled ? `Pausar ${flow.name}` : `Ativar ${flow.name}`}
                        title={flow.enabled ? 'Regra Ativa' : 'Regra Pausada'}
                      />
                    }
                    trailing={
                      flows.length > 1 ? (
                        <Button
                          variant={confirmDeleteFlowId.value === flow.id ? 'destructive' : 'ghost'}
                          size={confirmDeleteFlowId.value === flow.id ? 'xs' : 'icon-xs'}
                          reveal={confirmDeleteFlowId.value === flow.id ? undefined : 'hover'}
                          onClick={() => {
                            if (confirmDeleteFlowId.value !== flow.id) {
                              confirmDeleteFlowId.value = flow.id;
                              return;
                            }
                            confirmDeleteFlowId.value = null;
                            void handleDeleteFlow(flow.id);
                          }}
                          aria-label={`Excluir ${flow.name}`}
                          title={
                            confirmDeleteFlowId.value === flow.id ? 'Clique novamente para excluir' : 'Excluir Fluxo'
                          }
                        >
                          {confirmDeleteFlowId.value === flow.id ? (
                            <span>Excluir?</span>
                          ) : (
                            <Trash2 className="h-3 w-3" />
                          )}
                        </Button>
                      ) : undefined
                    }
                  >
                    <span className="truncate font-medium">{flow.name}</span>
                  </ListItem>
                ))}
              </div>
            </Surface>

            <div className="relative flex-1 min-w-0">
              {loading ? (
                <EmptyState title="Carregando regras de automação..." className="h-full" />
              ) : (
                <AutomationCanvas
                  initialGraph={graph}
                  activeFlowId={activeFlowId}
                  obsConnected={obsConnected}
                  obsPort={obsStatus.port}
                  onOpenObsConfig={() => setIsObsConfigOpen(true)}
                  onSaveGraph={handleSaveGraph}
                  onTestTrigger={handleTestTrigger}
                />
              )}
            </div>
          </>
        ) : (
          <AutomationHistoryPanel history={history} onRefresh={loadHistory} onClear={() => void handleClearHistory()} />
        )}
      </div>

      <ObsConnectionModal
        isOpen={isObsConfigOpen}
        initialConfig={graph.obsConnection}
        status={obsStatus}
        onClose={() => setIsObsConfigOpen(false)}
        onSaveConfig={handleSaveObsConfig}
      />
    </Modal>
  );
}
