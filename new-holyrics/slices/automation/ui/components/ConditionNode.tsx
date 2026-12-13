/**
 * @module slices/automation/ui/components/ConditionNode
 * @description Nó visual de Condição / Filtro com ramificações True / False para o editor DAG.
 */

import { Handle, Position } from '@xyflow/react';
import { GitBranch } from 'lucide-react';
import type { AutomationNode } from '../../contracts/automation-contracts';

/**
 * Propriedades do nó de condição no canvas ReactFlow.
 */
interface ConditionNodeProps {
  data: AutomationNode;
}

/**
 * Nó de Condição / Filtro com ramificações True / False.
 */
export function ConditionNode({ data }: ConditionNodeProps) {
  const config = data.conditionConfig;

  return (
    <div className="relative min-w-[200px] rounded-lg border border-amber-500/30 bg-zinc-900/95 p-3 shadow-xl backdrop-blur-md">
      <Handle type="target" position={Position.Left} className="!h-2.5 !w-2.5 !bg-amber-400 !border-zinc-900" />

      <div className="flex items-center gap-2 mb-1.5">
        <span className="flex h-5 w-5 items-center justify-center rounded bg-amber-500/20 text-amber-400">
          <GitBranch className="h-3 w-3" />
        </span>
        <span className="text-[10px] font-mono font-bold tracking-wider uppercase text-amber-400">Condição</span>
      </div>
      <p className="text-xs font-semibold text-zinc-100">{data.label}</p>
      {config && (
        <div className="mt-1 flex items-center gap-1 rounded bg-zinc-950/80 px-1.5 py-0.5 text-[10px] font-mono text-amber-300">
          <span>{config.field}</span>
          <span className="text-zinc-500">{config.operator}</span>
          <span className="text-white">"{config.value}"</span>
        </div>
      )}

      <div className="absolute -right-3 top-3 flex items-center gap-1">
        <span className="text-[8px] font-mono text-emerald-400">T</span>
        <Handle
          id="true"
          type="source"
          position={Position.Right}
          className="!h-2.5 !w-2.5 !bg-emerald-400 !border-zinc-900"
        />
      </div>

      <div className="absolute -right-3 bottom-3 flex items-center gap-1">
        <span className="text-[8px] font-mono text-rose-400">F</span>
        <Handle
          id="false"
          type="source"
          position={Position.Right}
          className="!h-2.5 !w-2.5 !bg-rose-400 !border-zinc-900"
        />
      </div>
    </div>
  );
}
