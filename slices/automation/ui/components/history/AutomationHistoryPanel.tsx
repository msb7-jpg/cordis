/**
 * @module slices/automation/ui/components/AutomationHistoryPanel
 * @description Visualizador de histórico de execuções em 3 painéis (lista de runs, grafo somente-leitura e inspetor I/O).
 */

import { useComputed, useSignal } from '@preact/signals-react';
import { Trash2 } from '@ui/components/ui/icons';
import { RefreshButton } from '@ui/components/ui/refresh-button';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { EmptyState } from '@ui/components/ui/empty-state';
import { Surface } from '@ui/components/ui/surface';
import type { AutomationGraph, ExecutionTraceStep } from '../../../contracts/automation-contracts';
import type { ExecutionHistoryItem } from '../../services/automation-service';
import { AutomationHistoryGraphView } from './AutomationHistoryGraphView';
import { AutomationHistoryInspector } from './AutomationHistoryInspector';
import { HISTORY_STATUS_LABELS, resolveHistoryStatusBadgeVariant } from '../../utils/automation-history-helpers';

/** Propriedades do painel de histórico de execuções DAG. */
interface AutomationHistoryPanelProps {
  history: ExecutionHistoryItem[];
  graph?: AutomationGraph;
  onRefresh: () => void;
  onClear: () => void;
}

const TRIGGER_LABELS: Record<string, string> = {
  ON_SLIDE_CHANGE: 'Troca de Slide',
  ON_ITEM_SELECT: 'Seleção de Item',
  ON_OUTPUT_CONTROL: 'Controle de Saída',
  ON_HTTP_WEBHOOK: 'Webhook HTTP',
};

function RunListItem({
  entry,
  isSelected,
  onSelect,
}: {
  entry: ExecutionHistoryItem;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const triggerLabel = TRIGGER_LABELS[entry.triggerType] ?? entry.triggerType;
  const stepCount = entry.steps?.length ?? entry.nodesExecuted;

  return (
    <Surface tone={isSelected ? 'elevated' : 'transparent'} motion="colors">
      <Button variant="unstyled" size="fill" onClick={onSelect} data-testid={`history-entry-${entry.id}`}>
        <div className="flex w-full flex-col gap-1 px-3 py-2.5 text-left">
          <div className="flex w-full items-center justify-between gap-2">
            <span className="truncate text-xs font-semibold text-foreground">{triggerLabel}</span>
            <span className="shrink-0 font-mono text-2xs tabular-nums text-subtle-foreground">
              {new Date(entry.timestamp).toLocaleTimeString()}
            </span>
          </div>
          <div className="flex w-full items-center justify-between gap-2">
            <Badge variant={resolveHistoryStatusBadgeVariant(entry.status)} size="xs">
              {HISTORY_STATUS_LABELS[entry.status]}
            </Badge>
            <span className="font-mono text-2xs tabular-nums text-muted-foreground">
              {stepCount} {stepCount === 1 ? 'etapa' : 'etapas'}
            </span>
          </div>
        </div>
      </Button>
    </Surface>
  );
}

/**
 * Exibe execuções passadas no padrão Power Automate: seletor à esquerda, grafo somente-leitura ao centro e I/O à direita.
 *
 * @param props - Entradas de histórico, grafo opcional e callbacks de atualização/limpeza.
 * @returns Painel interativo de histórico de execuções em 3 painéis.
 */
export function AutomationHistoryPanel({ history, graph, onRefresh, onClear }: AutomationHistoryPanelProps) {
  const selectedRunId = useSignal<string | null>(null);
  const selectedNodeId = useSignal<string | null>(null);

  const selectedRun = useComputed<ExecutionHistoryItem | null>(() => {
    if (history.length === 0) return null;
    return history.find(entry => entry.id === selectedRunId.value) ?? history[0] ?? null;
  });

  const selectedStep = useComputed<ExecutionTraceStep | null>(() => {
    const steps = selectedRun.value?.steps ?? [];
    if (steps.length === 0) return null;
    return steps.find(step => step.nodeId === selectedNodeId.value) ?? steps[0] ?? null;
  });

  const handleSelectRun = (run: ExecutionHistoryItem) => {
    selectedRunId.value = run.id;
    selectedNodeId.value = run.steps?.[0]?.nodeId ?? null;
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col text-xs">
      <Surface border="bottom" padding="bar-lg" className="flex items-center justify-between">
        <span className="font-semibold text-foreground-soft">Últimas Execuções ({history.length})</span>
        <div className="flex items-center gap-2">
          <RefreshButton variant="secondary" size="xs" iconClassName="h-3 w-3" onClick={onRefresh}>
            Atualizar
          </RefreshButton>
          <Button variant="destructive" size="xs" onClick={onClear}>
            <Trash2 className="h-3 w-3" /> Limpar
          </Button>
        </div>
      </Surface>

      {!selectedRun.value ? (
        <EmptyState
          title="Nenhuma execução registrada nesta sessão."
          description='Clique em "Testar Fluxo" ou projete um slide.'
          className="flex-1"
        />
      ) : (
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <Surface as="aside" tone="canvas" border="right" divided overflow="y-auto" className="w-72 shrink-0">
            {history.map(entry => (
              <RunListItem
                key={entry.id}
                entry={entry}
                isSelected={entry.id === selectedRun.value?.id}
                onSelect={() => handleSelectRun(entry)}
              />
            ))}
          </Surface>

          <AutomationHistoryGraphView
            entry={selectedRun.value}
            graph={graph}
            selectedNodeId={selectedStep.value?.nodeId ?? null}
            onSelectNode={nodeId => {
              selectedNodeId.value = nodeId;
            }}
          />

          <AutomationHistoryInspector step={selectedStep.value} />
        </div>
      )}
    </div>
  );
}
