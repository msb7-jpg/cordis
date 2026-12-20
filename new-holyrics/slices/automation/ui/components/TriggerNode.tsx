/**
 * @module slices/automation/ui/components/TriggerNode
 * @description Nó visual de Gatilho (Trigger) para o editor DAG de automações.
 */

import { Handle, Position } from '@xyflow/react';
import { Zap } from 'lucide-react';
import { Badge } from '@ui/components/ui/badge';
import { Card } from '@ui/components/ui/card';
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
    <Card variant="elevated" padding="sm" className="min-w-44">
      <div className="mb-1.5 flex items-center gap-2">
        <Badge variant="secondary" size="xs">
          <Zap className="h-3 w-3" />
          Gatilho
        </Badge>
      </div>
      <p className="text-xs font-semibold text-foreground">{data.label}</p>
      <span className="font-mono text-2xs text-muted-foreground">{triggerLabel}</span>

      <Handle type="source" position={Position.Right} className="!h-2.5 !w-2.5 !bg-accent !border-surface" />
    </Card>
  );
}
