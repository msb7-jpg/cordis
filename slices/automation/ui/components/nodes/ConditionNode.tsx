/**
 * @module slices/automation/ui/components/ConditionNode
 * @description Nó visual de Condição / Filtro com ramificações True / False e feedback de execução.
 */

import { Handle, Position } from '@xyflow/react';
import { GitBranch } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Card } from '@ui/components/ui/card';
import { Surface } from '@ui/components/ui/surface';
import type { AutomationNode } from '../../../contracts/automation-contracts';
import type { NodeExecutionState } from '../../hooks/useAutomationExecutionPlayback';
import { AutomationNodeExecBadge } from './AutomationNodeExecBadge';

/**
 * Propriedades do nó de condição no canvas ReactFlow.
 */
interface ConditionNodeProps {
  data: AutomationNode & { execState?: NodeExecutionState };
}

/**
 * Nó de Condição / Filtro com ramificações True / False.
 */
export function ConditionNode({ data }: ConditionNodeProps) {
  const config = data.conditionConfig;
  const isRunning = data.execState?.status === 'running';
  const isSuccess = data.execState?.status === 'success';
  const cardVariant = isRunning ? 'selected' : isSuccess ? 'positive' : 'warning';

  return (
    <div className={isRunning ? 'animate-node-pulse' : undefined}>
      <Card variant={cardVariant} padding="sm" className="relative min-w-52">
        <Handle type="target" position={Position.Left} className="!h-2.5 !w-2.5 !bg-warning !border-surface" />

        <div className="mb-1.5 flex items-center gap-2">
          <Badge variant="warning" size="xs">
            <GitBranch className="h-3 w-3" />
            Condição
          </Badge>
        </div>
        <p className="text-xs font-semibold text-foreground">{data.label}</p>
        {config && (
          <Surface
            tone="canvas-subtle"
            textTone="warning"
            textSize="2xs"
            mono
            radius="sm"
            padding="xs"
            gap="xs"
            className="mt-1 flex items-center"
          >
            <span>{config.field}</span>
            <span className="text-subtle-foreground">{config.operator}</span>
            <span className="text-foreground-strong">&quot;{config.value}&quot;</span>
          </Surface>
        )}
        <AutomationNodeExecBadge execState={data.execState} />

        <div className="absolute -right-3 top-3 flex items-center gap-1">
          <span className="font-mono text-3xs text-live-foreground">T</span>
          <Handle
            id="true"
            type="source"
            position={Position.Right}
            className="!h-2.5 !w-2.5 !bg-live-foreground !border-surface"
          />
        </div>

        <div className="absolute -right-3 bottom-3 flex items-center gap-1">
          <span className="font-mono text-3xs text-destructive-foreground">F</span>
          <Handle
            id="false"
            type="source"
            position={Position.Right}
            className="!h-2.5 !w-2.5 !bg-destructive-foreground !border-surface"
          />
        </div>
      </Card>
    </div>
  );
}
