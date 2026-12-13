/**
 * @module slices/automation/ui/components/TriggerNode
 * @description Nó visual de Gatilho (Trigger) para o editor DAG de automações.
 */

import { Handle, Position } from '@xyflow/react';
import { Zap } from 'lucide-react';
import type { AutomationNode } from '../../contracts/automation-contracts';

/**
 * Propriedades do nó de gatilho no canvas ReactFlow.
 */
interface TriggerNodeProps {
  data: AutomationNode;
}

/**
 * Nó de Gatilho (Trigger) disparado por eventos da FSM ou webhooks.
 */
export function TriggerNode({ data }: TriggerNodeProps) {
  const triggerLabel =
    data.triggerConfig?.type === 'ON_SLIDE_CHANGE'
      ? 'Troca de Slide'
      : data.triggerConfig?.type === 'ON_ITEM_SELECT'
        ? 'Seleção de Item'
        : data.triggerConfig?.type === 'ON_OUTPUT_CONTROL'
          ? 'Controle de Saída'
          : 'Webhook HTTP';

  return (
    <div className="min-w-[180px] rounded-lg border border-zinc-700 bg-zinc-900/95 p-3 shadow-xl backdrop-blur-md">
      <div className="flex items-center gap-2 mb-1.5">
        <span className="flex h-5 w-5 items-center justify-center rounded bg-zinc-800 text-zinc-400">
          <Zap className="h-3 w-3" />
        </span>
        <span className="text-[10px] font-mono font-bold tracking-wider uppercase text-zinc-400">Gatilho</span>
      </div>
      <p className="text-xs font-semibold text-zinc-100">{data.label}</p>
      <span className="text-[10px] text-zinc-400 font-mono">{triggerLabel}</span>

      <Handle type="source" position={Position.Right} className="!h-2.5 !w-2.5 !bg-sky-400 !border-zinc-900" />
    </div>
  );
}
