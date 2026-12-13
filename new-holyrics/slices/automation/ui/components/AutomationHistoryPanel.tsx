/**
 * @module slices/automation/ui/components/AutomationHistoryPanel
 * @description Painel de histórico de execuções do motor DAG dentro do modal de automações.
 */

import { Trash2, RefreshCw } from 'lucide-react';
import type { ExecutionHistoryItem } from '../hooks/useAutomationModal';

/**
 * Propriedades do painel de histórico de execuções DAG.
 */
interface AutomationHistoryPanelProps {
  history: ExecutionHistoryItem[];
  onRefresh: () => void;
  onClear: () => void;
}

/**
 * Exibe a lista cronológica de execuções recentes do motor de automação.
 */
export function AutomationHistoryPanel({ history, onRefresh, onClear }: AutomationHistoryPanelProps) {
  return (
    <div className="flex flex-1 flex-col p-5 overflow-y-auto text-xs">
      <div className="mb-3 flex items-center justify-between">
        <span className="font-semibold text-zinc-300">Últimas Execuções ({history.length})</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            className="flex items-center gap-1 rounded bg-zinc-900 border border-zinc-800 px-2.5 py-1 text-zinc-200 hover:bg-zinc-800"
          >
            <RefreshCw className="h-3 w-3" /> Atualizar
          </button>
          <button
            type="button"
            onClick={onClear}
            className="flex items-center gap-1 rounded bg-rose-500/15 px-2.5 py-1 text-rose-300 hover:bg-rose-500/25"
          >
            <Trash2 className="h-3 w-3" /> Limpar
          </button>
        </div>
      </div>

      {history.length === 0 ? (
        <div className="flex flex-1 items-center justify-center text-zinc-500">
          Nenhuma execução registrada nesta sessão. Clique em &quot;Testar Fluxo&quot; ou projete um slide.
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {history.map(entry => (
            <div
              key={entry.id}
              className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2.5"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                    entry.status === 'success'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : entry.status === 'error'
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-zinc-700 text-zinc-300'
                  }`}
                >
                  {entry.status}
                </span>
                <div>
                  <p className="font-semibold text-zinc-100">{entry.triggerType}</p>
                  <p className="text-[11px] text-zinc-400">{entry.details}</p>
                </div>
              </div>
              <span className="font-mono text-[10px] text-zinc-500">
                {new Date(entry.timestamp).toLocaleTimeString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
