/**
 * @module slices/automation/ui/components/AutomationModal
 * @description Modal de automações DAG com múltiplas regras/fluxos, editor interativo e histórico de execuções.
 */

import { X, Cpu, Plus, Trash2, History, Workflow } from 'lucide-react';
import { AutomationCanvas } from './AutomationCanvas';
import { AutomationHistoryPanel } from './AutomationHistoryPanel';
import { useAutomationModal } from '../hooks/useAutomationModal';

/**
 * Propriedades do modal de automações e integrações DAG.
 */
interface AutomationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Diálogo modal para gerenciamento de múltiplas regras de automação e histórico de execução.
 */
export function AutomationModal({ isOpen, onClose }: AutomationModalProps) {
  const {
    graph,
    obsConnected,
    loading,
    activeTab,
    setActiveTab,
    activeFlowId,
    setActiveFlowId,
    flows,
    history,
    loadHistory,
    handleSaveGraph,
    handleCreateFlow,
    handleToggleFlow,
    handleDeleteFlow,
    handleTestTrigger,
    handleClearHistory,
  } = useAutomationModal(isOpen, onClose);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-5 select-none animate-in fade-in duration-150">
      <div className="flex h-[90vh] w-full max-w-6xl flex-col rounded-xl border border-zinc-800 bg-zinc-950 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-950 px-5 py-3">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-800 text-zinc-400">
                <Cpu className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-zinc-100">Automações & Integrações</h2>
                <p className="text-[11px] text-zinc-400">
                  Regras visuais integradas com OBS Studio, webhooks HTTP e projeção
                </p>
              </div>
            </div>

            <div className="flex items-center gap-0.5 rounded-lg bg-zinc-950/80 p-0.5 border border-zinc-800 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('EDITOR')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1 font-medium transition ${
                  activeTab === 'EDITOR' ? 'bg-sky-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Workflow className="h-3.5 w-3.5" />
                <span>Editor de Fluxos</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('HISTORY');
                  loadHistory();
                }}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1 font-medium transition ${
                  activeTab === 'HISTORY' ? 'bg-sky-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <History className="h-3.5 w-3.5" />
                <span>Histórico ({history.length})</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 transition"
            title="Fechar (Esc)"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-1 min-h-0 overflow-hidden">
          {activeTab === 'EDITOR' ? (
            <>
              <aside className="w-56 shrink-0 border-r border-zinc-800 bg-zinc-950 p-3 flex flex-col gap-2 text-xs">
                <div className="flex items-center justify-between pb-1 border-b border-zinc-800">
                  <span className="font-semibold uppercase tracking-wider text-[10px] text-zinc-400">
                    Regras / Fluxos ({flows.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCreateFlow()}
                    title="Novo Fluxo de Automação"
                    className="flex items-center gap-1 rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-200 hover:bg-zinc-800"
                  >
                    <Plus className="h-3 w-3" /> Novo
                  </button>
                </div>

                <div className="flex flex-col gap-1 overflow-y-auto flex-1">
                  {flows.map(flow => {
                    const isSelected = flow.id === activeFlowId;
                    return (
                      <div
                        key={flow.id}
                        onClick={() => setActiveFlowId(flow.id)}
                        className={`group flex items-center justify-between rounded-md px-2.5 py-2 cursor-pointer transition ${
                          isSelected ? 'bg-zinc-800 text-white ring-1 ring-zinc-600' : 'text-zinc-300 hover:bg-zinc-800'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={flow.enabled}
                            onClick={event => event.stopPropagation()}
                            onChange={() => void handleToggleFlow(flow.id)}
                            title={flow.enabled ? 'Regra Ativa' : 'Regra Pausada'}
                            className="h-3.5 w-3.5 accent-emerald-500 cursor-pointer shrink-0"
                          />
                          <span className="truncate font-medium">{flow.name}</span>
                        </div>
                        {flows.length > 1 && (
                          <button
                            type="button"
                            onClick={event => {
                              event.stopPropagation();
                              void handleDeleteFlow(flow.id);
                            }}
                            title="Excluir Fluxo"
                            className="opacity-0 group-hover:opacity-100 rounded p-0.5 text-zinc-500 hover:text-rose-400 transition"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </aside>

              <div className="flex-1 min-w-0 relative">
                {loading ? (
                  <div className="flex h-full w-full items-center justify-center text-xs text-zinc-400 font-mono">
                    Carregando regras de automação...
                  </div>
                ) : (
                  <AutomationCanvas
                    initialGraph={graph}
                    activeFlowId={activeFlowId}
                    obsConnected={obsConnected}
                    onSaveGraph={handleSaveGraph}
                    onTestTrigger={handleTestTrigger}
                  />
                )}
              </div>
            </>
          ) : (
            <AutomationHistoryPanel
              history={history}
              onRefresh={loadHistory}
              onClear={() => void handleClearHistory()}
            />
          )}
        </div>
      </div>
    </div>
  );
}
