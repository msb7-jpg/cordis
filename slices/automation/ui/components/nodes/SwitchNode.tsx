/**
 * @module slices/automation/ui/components/SwitchNode
 * @description Nó visual de roteamento múltiplo (`SWITCH`) com uma saída por regra e fallback `default`.
 */

import { Handle, Position } from '@xyflow/react';
import { GitBranch } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Card } from '@ui/components/ui/card';
import { Surface } from '@ui/components/ui/surface';
import type { AutomationNode } from '../../../contracts/automation-contracts';
import type { NodeExecutionState } from '../../hooks/useAutomationExecutionPlayback';
import { AutomationNodeExecBadge } from './AutomationNodeExecBadge';

interface SwitchNodeProps {
  data: AutomationNode & { execState?: NodeExecutionState };
}

/**
 * Nó de roteamento múltiplo (`SWITCH` / first-match-wins) com saídas nomeadas por regra e saída padrão.
 */
export function SwitchNode({ data }: SwitchNodeProps) {
  const config = data.switchConfig;
  const cases = config?.cases ?? [];
  const isRunning = data.execState?.status === 'running';
  const isSuccess = data.execState?.status === 'success';
  const cardVariant = isRunning ? 'selected' : isSuccess ? 'positive' : 'warning';

  return (
    <div className={isRunning ? 'animate-node-pulse' : undefined}>
      <Card variant={cardVariant} padding="sm" className="relative min-w-56">
        <Handle type="target" position={Position.Left} className="!h-2.5 !w-2.5 !bg-warning !border-surface" />

        <div className="mb-1.5 flex items-center gap-2">
          <Badge variant="warning" size="xs">
            <GitBranch className="h-3 w-3" />
            Switch
          </Badge>
          {config && <span className="font-mono text-3xs text-subtle-foreground">{config.field}</span>}
        </div>
        <p className="mb-2 text-xs font-semibold text-foreground">{data.label}</p>

        <div className="flex flex-col gap-1">
          {cases.map(switchCase => (
            <div key={switchCase.id} className="relative flex items-center justify-between gap-2 pr-2">
              <Surface
                tone="canvas-subtle"
                textTone="warning"
                textSize="2xs"
                mono
                radius="sm"
                padding="xs"
                gap="xs"
                className="flex min-w-0 flex-1 items-center"
              >
                <span className="truncate text-foreground-strong">
                  {switchCase.label || switchCase.value || switchCase.id}
                </span>
              </Surface>
              <Handle
                id={switchCase.id}
                type="source"
                position={Position.Right}
                className="!h-2.5 !w-2.5 !bg-live-foreground !border-surface"
              />
            </div>
          ))}

          <div className="relative flex items-center justify-between gap-2 pr-2 pt-0.5">
            <span className="font-mono text-3xs text-muted-foreground">Outro (default)</span>
            <Handle
              id="default"
              type="source"
              position={Position.Right}
              className="!h-2.5 !w-2.5 !bg-muted-foreground !border-surface"
            />
          </div>
        </div>

        <AutomationNodeExecBadge execState={data.execState} />
      </Card>
    </div>
  );
}
