/**
 * @module slices/automation/ui/components/AutomationNodeExecBadge
 * @description Selo compacto e animado de status de execução passo a passo exibido nos nós do canvas DAG.
 */

import { CheckCircle2, Loader2, XCircle } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import type { NodeExecutionState } from '../../hooks/useAutomationExecutionPlayback';

/**
 * Propriedades do indicador visual de execução do nó DAG.
 */
interface AutomationNodeExecBadgeProps {
  execState?: NodeExecutionState;
}

/**
 * Renderiza o selo de execução (`Executando...`, sucesso com duração ou erro) e resumo contextual.
 */
export function AutomationNodeExecBadge({ execState }: AutomationNodeExecBadgeProps) {
  if (!execState) return null;

  if (execState.status === 'running') {
    return (
      <div className="mt-1.5 flex items-center gap-1.5">
        <Badge variant="accent" size="xs">
          <Loader2 className="h-2.5 w-2.5 animate-spin" />
          <span>Executando...</span>
        </Badge>
      </div>
    );
  }

  const isError = execState.status === 'error';
  return (
    <div className="mt-1.5 flex flex-col gap-1">
      <div className="flex items-center gap-1.5">
        <Badge variant={isError ? 'destructive' : 'positive'} size="xs">
          {isError ? <XCircle className="h-2.5 w-2.5" /> : <CheckCircle2 className="h-2.5 w-2.5" />}
          <span>{isError ? 'Erro' : `${execState.durationMs ?? 0}ms`}</span>
        </Badge>
      </div>
      {execState.summary && (
        <span className="max-w-44 truncate text-2xs text-foreground-soft" title={execState.summary}>
          {execState.summary}
        </span>
      )}
    </div>
  );
}
