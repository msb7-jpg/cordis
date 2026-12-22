/**
 * @module slices/automation/ui/components/AutomationHistoryPanel
 * @description Painel de histórico e inspeção detalhada de entradas/saídas por nó (estilo Power Automate).
 */

import { useSignal } from '@preact/signals-react';
import { ChevronDown, ChevronRight, RefreshCw, Trash2 } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { EmptyState } from '@ui/components/ui/empty-state';
import { Surface } from '@ui/components/ui/surface';
import type { ExecutionTraceStep } from '../../contracts/automation-contracts';
import type { ExecutionHistoryItem } from '../services/automation-service';

/** Propriedades do painel de histórico de execuções DAG. */
interface AutomationHistoryPanelProps {
  history: ExecutionHistoryItem[];
  onRefresh: () => void;
  onClear: () => void;
}

const STATUS_LABELS: Record<'success' | 'error' | 'skipped', string> = {
  success: 'Concluído',
  error: 'Erro',
  skipped: 'Ignorado',
};

const TRIGGER_LABELS: Record<string, string> = {
  ON_SLIDE_CHANGE: 'Troca de Slide',
  ON_ITEM_SELECT: 'Seleção de Item',
  ON_OUTPUT_CONTROL: 'Controle de Saída',
  ON_HTTP_WEBHOOK: 'Webhook HTTP',
};

function TraceJsonBlock({ title, data }: { title: string; data?: Record<string, unknown> }) {
  if (!data || Object.keys(data).length === 0) return null;
  return (
    <div className="flex flex-col gap-1 min-w-0">
      <span className="font-mono text-2xs font-semibold uppercase tracking-wider text-subtle-foreground">{title}</span>
      <Surface tone="canvas" border="all" radius="md" padding="xs" overflow="auto" className="max-h-40">
        <pre className="font-mono text-2xs leading-relaxed text-foreground-soft whitespace-pre-wrap break-all">
          {JSON.stringify(data, null, 2)}
        </pre>
      </Surface>
    </div>
  );
}

function TraceStepDetailCard({ step }: { step: ExecutionTraceStep }) {
  const badgeVariant = step.status === 'success' ? 'positive' : step.status === 'error' ? 'destructive' : 'secondary';
  return (
    <Card variant="recessed" padding="sm" gap="xs" className="flex flex-col">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Badge variant={badgeVariant} size="xs">
            {STATUS_LABELS[step.status]}
          </Badge>
          <span className="truncate font-semibold text-foreground">{step.label}</span>
        </div>
        <span className="shrink-0 font-mono text-2xs tabular-nums text-muted-foreground">{step.durationMs}ms</span>
      </div>
      <p className="text-caption text-muted-foreground">{step.summary}</p>
      {step.error && (
        <Surface tone="destructive" border="destructive" radius="md" padding="xs" textSize="2xs">
          {step.error}
        </Surface>
      )}
      <div className="mt-1 grid grid-cols-1 gap-2 md:grid-cols-2">
        <TraceJsonBlock title="Entrada (Input)" data={step.input} />
        <TraceJsonBlock title="Saída (Output)" data={step.output} />
      </div>
    </Card>
  );
}

/**
 * Exibe a lista cronológica de execuções com inspeção expansível de Entrada/Saída por nó.
 *
 * @param props - Entradas de histórico e callbacks de atualização/limpeza.
 * @returns Painel interativo de histórico de execuções.
 */
export function AutomationHistoryPanel({ history, onRefresh, onClear }: AutomationHistoryPanelProps) {
  const expandedId = useSignal<string | null>(null);

  return (
    <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-foreground-soft">Últimas Execuções ({history.length})</span>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="xs" onClick={onRefresh}>
            <RefreshCw className="h-3 w-3" /> Atualizar
          </Button>
          <Button variant="destructive" size="xs" onClick={onClear}>
            <Trash2 className="h-3 w-3" /> Limpar
          </Button>
        </div>
      </div>

      {history.length === 0 ? (
        <EmptyState
          title="Nenhuma execução registrada nesta sessão."
          description='Clique em "Testar Fluxo" ou projete um slide.'
          className="flex-1"
        />
      ) : (
        <div className="flex flex-col gap-2">
          {history.map(entry => {
            const isExpanded = expandedId.value === entry.id;
            const steps = entry.steps ?? [];
            const triggerLabel = TRIGGER_LABELS[entry.triggerType] ?? entry.triggerType;
            return (
              <Card key={entry.id} variant="default" padding="sm" gap="sm" className="flex flex-col">
                <Button
                  variant="unstyled"
                  size="fill"
                  onClick={() => {
                    expandedId.value = isExpanded ? null : entry.id;
                  }}
                  data-testid={`history-entry-${entry.id}`}
                >
                  <div className="flex w-full items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {isExpanded ? (
                        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      )}
                      <Badge
                        variant={
                          entry.status === 'success'
                            ? 'positive'
                            : entry.status === 'error'
                              ? 'destructive'
                              : 'secondary'
                        }
                        size="xs"
                      >
                        {STATUS_LABELS[entry.status]}
                      </Badge>
                      <div className="min-w-0 text-left">
                        <p className="truncate font-semibold text-foreground">{triggerLabel}</p>
                        <p className="truncate text-caption text-muted-foreground">{entry.details}</p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-2xs text-subtle-foreground tabular-nums">
                      {new Date(entry.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                </Button>

                {isExpanded && (
                  <Surface
                    border="top"
                    padding="t-sm"
                    gap="sm"
                    className="flex flex-col"
                    data-testid="history-trace-steps"
                  >
                    {steps.length === 0 ? (
                      <p className="text-caption text-muted-foreground">Nenhum nó executado neste evento.</p>
                    ) : (
                      steps.map((step, idx) => <TraceStepDetailCard key={`${step.nodeId}-${idx}`} step={step} />)
                    )}
                  </Surface>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
