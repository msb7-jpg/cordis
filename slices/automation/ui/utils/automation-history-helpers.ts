/**
 * @module slices/automation/ui/components/automation-history-helpers
 * @description Rótulos e mapeamento de variantes de status compartilhados pelo visualizador de histórico DAG.
 */

import type { ExecutionTraceStep } from '../../contracts/automation-contracts';

/**
 * Rótulos localizados em português para o status de execuções e etapas DAG.
 */
export const HISTORY_STATUS_LABELS: Record<ExecutionTraceStep['status'], string> = {
  success: 'Concluído',
  error: 'Erro',
  skipped: 'Ignorado',
};

/**
 * Mapeia o status de execução/etapa para a variante visual do componente `Badge`.
 *
 * @param status - Status do run ou da etapa individual.
 * @returns Variante tipada de cor para `Badge`.
 */
export function resolveHistoryStatusBadgeVariant(
  status: ExecutionTraceStep['status'],
): 'positive' | 'destructive' | 'secondary' {
  if (status === 'success') return 'positive';
  if (status === 'error') return 'destructive';
  return 'secondary';
}
