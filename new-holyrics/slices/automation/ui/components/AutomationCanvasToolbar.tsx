/**
 * @module slices/automation/ui/components/AutomationCanvasToolbar
 * @description Barra superior de status OBS, criação de nós e persistência do editor DAG.
 */

import { Plus, Save, Play, CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import type { AutomationNode } from '../../contracts/automation-contracts';

/**
 * Propriedades da barra superior do editor visual de automações.
 */
interface AutomationCanvasToolbarProps {
  obsConnected: boolean;
  saveStatus: string | null;
  errorMessage: string | null;
  hasTestTrigger: boolean;
  onAddNode: (kind: AutomationNode['kind']) => void;
  onRunTest: () => void;
  onSave: () => void;
}

/**
 * Barra superior com status do OBS, botões de criação de nós, teste e salvamento.
 */
export function AutomationCanvasToolbar({
  obsConnected,
  saveStatus,
  errorMessage,
  hasTestTrigger,
  onAddNode,
  onRunTest,
  onSave,
}: AutomationCanvasToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-900 px-4 py-2">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 rounded-full bg-zinc-800/80 px-2.5 py-0.5 text-[10px] font-mono border border-zinc-800">
          <span
            className={`h-2 w-2 rounded-full ${
              obsConnected ? 'bg-emerald-400 shadow-sm shadow-emerald-400/50' : 'bg-zinc-600'
            }`}
          />
          <span className={obsConnected ? 'text-emerald-400' : 'text-zinc-400'}>
            {obsConnected ? 'OBS Conectado (4455)' : 'OBS Desconectado'}
          </span>
        </div>

        {saveStatus && (
          <span className="flex items-center gap-1 text-[11px] text-emerald-400">
            <CheckCircle2 className="h-3 w-3" />
            {saveStatus}
          </span>
        )}
        {errorMessage && (
          <span className="flex items-center gap-1 text-[11px] text-rose-400 font-mono">
            <AlertCircle className="h-3 w-3" />
            {errorMessage}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onAddNode('TRIGGER')}
          className="flex items-center gap-1 rounded bg-zinc-800 px-2 py-1 text-xs text-zinc-400 hover:bg-zinc-700 transition"
        >
          <Plus className="h-3 w-3" /> Gatilho
        </button>
        <button
          type="button"
          onClick={() => onAddNode('CONDITION')}
          className="flex items-center gap-1 rounded bg-zinc-800 px-2 py-1 text-xs text-amber-400 hover:bg-zinc-700 transition"
        >
          <Plus className="h-3 w-3" /> Condição
        </button>
        <button
          type="button"
          onClick={() => onAddNode('ACTION_OBS')}
          className="flex items-center gap-1 rounded bg-zinc-800 px-2 py-1 text-xs text-emerald-400 hover:bg-zinc-700 transition"
        >
          <Plus className="h-3 w-3" /> Ação OBS
        </button>
        <button
          type="button"
          onClick={() => onAddNode('ACTION_HTTP')}
          className="flex items-center gap-1 rounded bg-zinc-800 px-2 py-1 text-xs text-purple-400 hover:bg-zinc-700 transition"
        >
          <Plus className="h-3 w-3" /> HTTP
        </button>
        <button
          type="button"
          onClick={() => onAddNode('ACTION_DELAY')}
          className="flex items-center gap-1 rounded bg-zinc-800 px-2 py-1 text-xs text-zinc-300 hover:bg-zinc-700 transition"
        >
          <Clock className="h-3 w-3" /> Delay
        </button>

        {hasTestTrigger && (
          <button
            type="button"
            onClick={onRunTest}
            className="flex items-center gap-1 rounded bg-zinc-800 px-2.5 py-1 text-xs text-zinc-200 hover:bg-zinc-700 transition"
            title="Simular disparo deste fluxo"
          >
            <Play className="h-3 w-3 text-amber-400" /> Testar Fluxo
          </button>
        )}

        <button
          type="button"
          onClick={onSave}
          className="flex items-center gap-1.5 rounded bg-sky-500 px-3 py-1 text-xs font-semibold text-zinc-950 hover:bg-sky-400 transition shadow-sm"
        >
          <Save className="h-3.5 w-3.5" /> Salvar Regras
        </button>
      </div>
    </div>
  );
}
