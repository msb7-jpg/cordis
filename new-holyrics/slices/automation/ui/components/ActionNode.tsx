/**
 * @module slices/automation/ui/components/ActionNode
 * @description Nó visual de Ação externa (OBS Studio, HTTP REST, FSM, Delay) para o editor DAG.
 */

import { Handle, Position } from '@xyflow/react';
import { Video, Globe, Layers, Clock } from 'lucide-react';
import type { AutomationNode } from '../../contracts/automation-contracts';

/**
 * Propriedades do nó de ação no canvas ReactFlow.
 */
interface ActionNodeProps {
  data: AutomationNode;
}

type ActionKind = 'ACTION_OBS' | 'ACTION_HTTP' | 'ACTION_FSM' | 'ACTION_DELAY';

interface ActionNodeMeta {
  borderClass: string;
  badgeBg: string;
  label: string;
  Icon: typeof Video;
}

const ACTION_NODE_META: Record<ActionKind, ActionNodeMeta> = {
  ACTION_OBS: {
    borderClass: 'border-emerald-500/30',
    badgeBg: 'bg-emerald-500/20 text-emerald-400',
    label: 'OBS v5',
    Icon: Video,
  },
  ACTION_HTTP: {
    borderClass: 'border-purple-500/30',
    badgeBg: 'bg-purple-500/20 text-purple-400',
    label: 'HTTP REST',
    Icon: Globe,
  },
  ACTION_FSM: {
    borderClass: 'border-cyan-500/30',
    badgeBg: 'bg-cyan-500/20 text-cyan-400',
    label: 'FSM Projeção',
    Icon: Layers,
  },
  ACTION_DELAY: {
    borderClass: 'border-zinc-500/30',
    badgeBg: 'bg-zinc-500/20 text-zinc-400',
    label: 'Delay',
    Icon: Clock,
  },
};

function ActionNodeSubtitle({ data }: ActionNodeProps) {
  switch (data.kind) {
    case 'ACTION_OBS':
      if (!data.actionObsConfig) return null;
      return (
        <p className="mt-1 text-[10px] text-emerald-300 font-mono truncate">
          {data.actionObsConfig.requestType}
          {data.actionObsConfig.sceneName ? ` → ${data.actionObsConfig.sceneName}` : ''}
        </p>
      );
    case 'ACTION_HTTP':
      if (!data.actionHttpConfig) return null;
      return (
        <p className="mt-1 text-[10px] text-purple-300 font-mono truncate">
          {data.actionHttpConfig.method} {data.actionHttpConfig.url}
        </p>
      );
    case 'ACTION_DELAY':
      if (!data.actionDelayConfig) return null;
      return <p className="mt-1 text-[10px] text-zinc-400 font-mono">Pausa: {data.actionDelayConfig.durationMs}ms</p>;
    default:
      return null;
  }
}

/**
 * Nó de Ação externa (OBS Studio, HTTP REST, FSM, Delay).
 */
export function ActionNode({ data }: ActionNodeProps) {
  const meta = ACTION_NODE_META[data.kind as ActionKind] ?? ACTION_NODE_META.ACTION_DELAY;
  const Icon = meta.Icon;

  return (
    <div
      className={`min-w-[200px] rounded-lg border ${meta.borderClass} bg-zinc-900/95 p-3 shadow-xl backdrop-blur-md`}
    >
      <Handle type="target" position={Position.Left} className="!h-2.5 !w-2.5 !bg-zinc-400 !border-zinc-900" />

      <div className="flex items-center gap-2 mb-1.5">
        <span className={`flex h-5 w-5 items-center justify-center rounded ${meta.badgeBg}`}>
          <Icon className="h-3 w-3" />
        </span>
        <span className="text-[10px] font-mono font-bold tracking-wider uppercase text-zinc-400">{meta.label}</span>
      </div>

      <p className="text-xs font-semibold text-zinc-100">{data.label}</p>
      <ActionNodeSubtitle data={data} />

      <Handle type="source" position={Position.Right} className="!h-2.5 !w-2.5 !bg-zinc-400 !border-zinc-900" />
    </div>
  );
}
