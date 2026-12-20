/**
 * @module slices/automation/ui/components/ActionNode
 * @description Nó visual de Ação externa (OBS Studio, HTTP REST, FSM, Delay) para o editor DAG.
 */

import { Handle, Position } from '@xyflow/react';
import { Video, Globe, Layers, Clock } from 'lucide-react';
import { Badge, type BadgeProps } from '@ui/components/ui/badge';
import { Card, type CardProps } from '@ui/components/ui/card';
import type { AutomationNode } from '../../contracts/automation-contracts';

/**
 * Propriedades do nó de ação no canvas ReactFlow.
 */
interface ActionNodeProps {
  data: AutomationNode;
}

type ActionKind = 'ACTION_OBS' | 'ACTION_HTTP' | 'ACTION_FSM' | 'ACTION_DELAY';

interface ActionNodeMeta {
  cardVariant: CardProps['variant'];
  badgeVariant: BadgeProps['variant'];
  label: string;
  Icon: typeof Video;
}

const ACTION_NODE_META: Record<ActionKind, ActionNodeMeta> = {
  ACTION_OBS: {
    cardVariant: 'positive',
    badgeVariant: 'positive',
    label: 'OBS v5',
    Icon: Video,
  },
  ACTION_HTTP: {
    cardVariant: 'info',
    badgeVariant: 'info',
    label: 'HTTP REST',
    Icon: Globe,
  },
  ACTION_FSM: {
    cardVariant: 'selected',
    badgeVariant: 'accent',
    label: 'FSM Projeção',
    Icon: Layers,
  },
  ACTION_DELAY: {
    cardVariant: 'default',
    badgeVariant: 'secondary',
    label: 'Delay',
    Icon: Clock,
  },
};

function ActionNodeSubtitle({ data }: ActionNodeProps) {
  switch (data.kind) {
    case 'ACTION_OBS':
      if (!data.actionObsConfig) return null;
      return (
        <p className="mt-1 truncate font-mono text-2xs text-live-soft">
          {data.actionObsConfig.requestType}
          {data.actionObsConfig.sceneName ? ` → ${data.actionObsConfig.sceneName}` : ''}
        </p>
      );
    case 'ACTION_HTTP':
      if (!data.actionHttpConfig) return null;
      return (
        <p className="mt-1 truncate font-mono text-2xs text-info-foreground">
          {data.actionHttpConfig.method} {data.actionHttpConfig.url}
        </p>
      );
    case 'ACTION_DELAY':
      if (!data.actionDelayConfig) return null;
      return (
        <p className="mt-1 font-mono text-2xs text-muted-foreground">Pausa: {data.actionDelayConfig.durationMs}ms</p>
      );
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
    <Card variant={meta.cardVariant} padding="sm" className="min-w-50">
      <Handle type="target" position={Position.Left} className="!h-2.5 !w-2.5 !bg-muted-foreground !border-surface" />

      <div className="mb-1.5 flex items-center gap-2">
        <Badge variant={meta.badgeVariant} size="xs">
          <Icon className="h-3 w-3" />
          {meta.label}
        </Badge>
      </div>

      <p className="text-xs font-semibold text-foreground">{data.label}</p>
      <ActionNodeSubtitle data={data} />

      <Handle type="source" position={Position.Right} className="!h-2.5 !w-2.5 !bg-muted-foreground !border-surface" />
    </Card>
  );
}
