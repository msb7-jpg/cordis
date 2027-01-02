/**
 * @module slices/automation/ui/components/AutomationHistoryGraphView
 * @description Visualizador somente-leitura do fluxo executado (estilo Power Automate) com fallback em lista ordenada.
 */

import { Background, BackgroundVariant, Controls, ReactFlow } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { EmptyState } from '@ui/components/ui/empty-state';
import { Surface } from '@ui/components/ui/surface';
import type { AutomationGraph, ExecutionTraceStep } from '../../../contracts/automation-contracts';
import { buildFlowEdges, decoratePlaybackGraph, toFlowNode } from '../../utils/automation-canvas-helpers';
import type { NodeExecutionState } from '../../hooks/useAutomationExecutionPlayback';
import type { ExecutionHistoryItem } from '../../services/automation-service';
import { ActionNode } from '../nodes/ActionNode';
import { HISTORY_STATUS_LABELS, resolveHistoryStatusBadgeVariant } from '../../utils/automation-history-helpers';
import { ConditionNode } from '../nodes/ConditionNode';
import { TriggerNode } from '../nodes/TriggerNode';

const HISTORY_NODE_TYPES = {
  triggerNode: TriggerNode,
  conditionNode: ConditionNode,
  actionNode: ActionNode,
};

function buildTraceDecorations(steps: ExecutionTraceStep[]): {
  nodeStatuses: Record<string, NodeExecutionState>;
  completedEdges: Record<string, 'success' | 'error'>;
} {
  const nodeStatuses: Record<string, NodeExecutionState> = {};
  const completedEdges: Record<string, 'success' | 'error'> = {};
  for (const step of steps) {
    nodeStatuses[step.nodeId] = {
      status: step.status,
      summary: step.summary,
      durationMs: step.durationMs,
    };
    if (step.viaEdgeId) {
      completedEdges[step.viaEdgeId] = step.status === 'error' ? 'error' : 'success';
    }
  }
  return { nodeStatuses, completedEdges };
}

function FallbackStepsList({
  steps,
  selectedNodeId,
  onSelectNode,
}: {
  steps: ExecutionTraceStep[];
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
}) {
  if (steps.length === 0) {
    return (
      <EmptyState
        title="Nenhum nó executado neste evento."
        description="Execute um teste de fluxo para visualizar cada etapa."
        className="flex-1"
      />
    );
  }

  return (
    <Surface divided overflow="y-auto" className="flex flex-1 flex-col">
      {steps.map((step, index) => {
        const isSelected = selectedNodeId === step.nodeId;
        return (
          <Surface
            key={`${step.nodeId}-${index}`}
            tone={isSelected ? 'elevated' : 'transparent'}
            motion="colors"
            className="w-full"
          >
            <Button variant="unstyled" size="fill" onClick={() => onSelectNode(step.nodeId)}>
              <div className="w-full px-4 py-3 text-left">
                <div className="flex w-full items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <Badge variant={resolveHistoryStatusBadgeVariant(step.status)} size="xs">
                      {HISTORY_STATUS_LABELS[step.status]}
                    </Badge>
                    <span className="truncate text-xs font-semibold text-foreground">{step.label}</span>
                  </div>
                  <span className="shrink-0 font-mono text-2xs tabular-nums text-muted-foreground">
                    {step.durationMs}ms
                  </span>
                </div>
                <p className="mt-1 truncate text-caption text-muted-foreground">{step.summary}</p>
              </div>
            </Button>
          </Surface>
        );
      })}
    </Surface>
  );
}

/**
 * Propriedades do visualizador somente-leitura do fluxo de execução.
 */
interface AutomationHistoryGraphViewProps {
  entry: ExecutionHistoryItem;
  graph?: AutomationGraph;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
}

/**
 * Renderiza o grafo da execução em modo somente-leitura ou lista ordenada quando o fluxo não possui nós.
 *
 * @param props - Execução selecionada, grafo opcional e callback de seleção de nó.
 * @returns Painel central de visualização do trace de execução.
 */
export function AutomationHistoryGraphView({
  entry,
  graph,
  selectedNodeId,
  onSelectNode,
}: AutomationHistoryGraphViewProps) {
  const flowId = entry.flowId || 'default';
  const flowNodes = graph ? graph.nodes.filter(node => (node.flowId || 'default') === flowId) : [];

  if (!graph || flowNodes.length === 0) {
    return (
      <Surface tone="canvas" className="flex min-w-0 flex-1 flex-col" data-testid="history-trace-steps">
        <FallbackStepsList steps={entry.steps ?? []} selectedNodeId={selectedNodeId} onSelectNode={onSelectNode} />
      </Surface>
    );
  }

  const nodeIds = new Set(flowNodes.map(node => node.id));
  const rfNodes = flowNodes.map(toFlowNode);
  const rfEdges = buildFlowEdges(graph, nodeIds);
  const { nodeStatuses, completedEdges } = buildTraceDecorations(entry.steps ?? []);
  const { decoratedNodes, decoratedEdges } = decoratePlaybackGraph(
    rfNodes,
    rfEdges,
    true,
    nodeStatuses,
    [],
    completedEdges,
  );

  return (
    <Surface tone="canvas" className="relative min-w-0 flex-1" data-testid="history-trace-steps">
      <ReactFlow
        nodes={decoratedNodes}
        edges={decoratedEdges}
        nodeTypes={HISTORY_NODE_TYPES}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable
        panOnDrag
        onNodeClick={(_event, node) => onSelectNode(node.id)}
        fitView
      >
        <Background variant={BackgroundVariant.Dots} color="var(--color-border-strong)" gap={16} size={1} />
        <Controls showInteractive={false} />
      </ReactFlow>
    </Surface>
  );
}
