/**
 * @module slices/automation/ui/components/MergeNode
 * @description Nó visual `MERGE` (`Unir / OR`) para convergir múltiplos gatilhos ou ramificações no editor DAG.
 */

import { Handle, Position } from '@xyflow/react';
import { GitMerge } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Card } from '@ui/components/ui/card';
import type { AutomationNode } from '../../../contracts/automation-contracts';
import type { NodeExecutionState } from '../../hooks/useAutomationExecutionPlayback';
import { AutomationNodeExecBadge } from './AutomationNodeExecBadge';

interface MergeNodeProps {
  data: AutomationNode & { execState?: NodeExecutionState };
}

/**
 * Nó lógico de convergência `OR` que permite unir múltiplos gatilhos ou saídas condicionais em uma única linha de ação.
 */
export function MergeNode({ data }: MergeNodeProps) {
  const isRunning = data.execState?.status === 'running';
  const isSuccess = data.execState?.status === 'success';
  const cardVariant = isRunning ? 'selected' : isSuccess ? 'positive' : 'elevated';

  return (
    <div className={isRunning ? 'animate-node-pulse' : undefined}>
      <Card variant={cardVariant} padding="sm" className="min-w-44">
        <Handle type="target" position={Position.Left} className="!h-2.5 !w-2.5 !bg-accent !border-surface" />
        <div className="mb-1.5 flex items-center gap-2">
          <Badge variant="secondary" size="xs">
            <GitMerge className="h-3 w-3" />
            Unir (OR)
          </Badge>
        </div>
        <p className="text-xs font-semibold text-foreground">{data.label}</p>
        <span className="font-mono text-2xs text-muted-foreground">Qualquer entrada ativa</span>
        <AutomationNodeExecBadge execState={data.execState} />
        <Handle type="source" position={Position.Right} className="!h-2.5 !w-2.5 !bg-accent !border-surface" />
      </Card>
    </div>
  );
}
