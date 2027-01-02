/**
 * @module slices/automation/ui/components/AutomationHistoryInspector
 * @description Painel lateral direito para inspeção detalhada de entrada, saída e erro de um nó/etapa no histórico DAG.
 */

import { Badge } from '@ui/components/ui/badge';
import { EmptyState } from '@ui/components/ui/empty-state';
import { Surface } from '@ui/components/ui/surface';
import type { ExecutionTraceStep } from '../../../contracts/automation-contracts';
import { HISTORY_STATUS_LABELS, resolveHistoryStatusBadgeVariant } from '../../utils/automation-history-helpers';

function TraceJsonSection({ title, data }: { title: string; data?: Record<string, unknown> }) {
  if (!data || Object.keys(data).length === 0) return null;
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="font-mono text-2xs font-semibold uppercase tracking-wider text-subtle-foreground">{title}</span>
      <Surface tone="canvas" border="all" radius="md" padding="xs" overflow="auto" className="max-h-56">
        <pre className="whitespace-pre-wrap break-all font-mono text-2xs leading-relaxed text-foreground-soft">
          {JSON.stringify(data, null, 2)}
        </pre>
      </Surface>
    </div>
  );
}

/**
 * Propriedades do inspetor de etapa do histórico de automações.
 */
interface AutomationHistoryInspectorProps {
  step: ExecutionTraceStep | null;
}

/**
 * Exibe os detalhes completos (status, duração, resumo, erro, entrada e saída JSON) do nó selecionado.
 *
 * @param props - Etapa selecionada para inspeção.
 * @returns Painel lateral de inspeção de I/O do nó.
 */
export function AutomationHistoryInspector({ step }: AutomationHistoryInspectorProps) {
  if (!step) {
    return (
      <Surface
        as="aside"
        tone="base"
        border="left"
        padding="md"
        className="flex w-80 shrink-0 flex-col"
        data-testid="history-inspector"
      >
        <EmptyState
          title="Selecione um nó"
          description="Clique em um nó no fluxo ou em uma etapa para inspecionar entrada e saída."
          className="flex-1"
        />
      </Surface>
    );
  }

  return (
    <Surface
      as="aside"
      tone="base"
      border="left"
      overflow="y-auto"
      className="flex w-80 shrink-0 flex-col"
      data-testid="history-inspector"
    >
      <Surface border="bottom" padding="bar-md" gap="xs" className="flex flex-col">
        <div className="flex items-center justify-between gap-2">
          <Badge variant={resolveHistoryStatusBadgeVariant(step.status)} size="xs">
            {HISTORY_STATUS_LABELS[step.status]}
          </Badge>
          <span className="shrink-0 font-mono text-2xs tabular-nums text-muted-foreground">{step.durationMs}ms</span>
        </div>
        <h3 className="truncate text-xs font-semibold text-foreground">{step.label}</h3>
        <p className="text-caption text-muted-foreground">{step.summary}</p>
      </Surface>

      <div className="flex flex-1 flex-col gap-3 p-4">
        {step.error && (
          <div className="flex flex-col gap-1">
            <span className="font-mono text-2xs font-semibold uppercase tracking-wider text-destructive-soft">
              Erro
            </span>
            <Surface tone="destructive" border="destructive" radius="md" padding="xs" textSize="2xs">
              {step.error}
            </Surface>
          </div>
        )}

        <TraceJsonSection title="Entrada (Input)" data={step.input} />
        <TraceJsonSection title="Saída (Output)" data={step.output} />
      </div>
    </Surface>
  );
}
