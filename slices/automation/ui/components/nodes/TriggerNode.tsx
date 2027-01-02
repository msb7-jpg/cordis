/**
 * @module slices/automation/ui/components/TriggerNode
 * @description Nó visual de Gatilho (Trigger) para o editor DAG de automações com feedback de execução.
 */

import { Handle, Position } from '@xyflow/react';
import { Zap } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Card } from '@ui/components/ui/card';
import type { AutomationNode } from '../../../contracts/automation-contracts';
import { TRIGGER_CATALOG } from '../../../contracts/automation-field-catalog';
import type { NodeExecutionState } from '../../hooks/useAutomationExecutionPlayback';
import { AutomationNodeExecBadge } from './AutomationNodeExecBadge';

/**
 * Propriedades do nó de gatilho no canvas ReactFlow.
 */
interface TriggerNodeProps {
  data: AutomationNode & { execState?: NodeExecutionState };
}

/**
 * Nó de Gatilho (Trigger) disparado por eventos da FSM ou webhooks.
 */
export function TriggerNode({ data }: TriggerNodeProps) {
  const triggerLabel = data.triggerConfig ? TRIGGER_CATALOG[data.triggerConfig.type].label : 'Gatilho';
  const isRunning = data.execState?.status === 'running';
  const isSuccess = data.execState?.status === 'success';
  const cardVariant = isRunning ? 'selected' : isSuccess ? 'positive' : 'elevated';

  return (
    <div className={isRunning ? 'animate-node-pulse' : undefined}>
      <Card variant={cardVariant} padding="sm" className="min-w-48">
        <div className="mb-1.5 flex items-center gap-2">
          <Badge variant="secondary" size="xs">
            <Zap className="h-3 w-3" />
            Gatilho
          </Badge>
        </div>
        <p className="text-xs font-semibold text-foreground">{data.label}</p>
        <span className="font-mono text-2xs text-muted-foreground">{triggerLabel}</span>
        <AutomationNodeExecBadge execState={data.execState} />

        <Handle type="source" position={Position.Right} className="!h-2.5 !w-2.5 !bg-accent !border-surface" />
      </Card>
    </div>
  );
}
