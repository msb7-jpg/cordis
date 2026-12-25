/**
 * @module slices/navigation/ui/queries/cli-queries
 * @description Fábrica de chaves e opções TanStack Query v5 para o estado da CLI.
 */

import { queryOptions } from '@tanstack/react-query';
import { cliService } from '../services/cli-service';

/**
 * Chaves hierárquicas de cache para estado e configuração da CLI.
 */
export const cliKeys = {
  all: ['cli'] as const,
  status: () => [...cliKeys.all, 'status'] as const,
};

/**
 * Opções de consulta para leitura do status e da configuração da CLI.
 *
 * @param enabled - Define se a consulta deve executar (ex.: apenas quando o modal está aberto).
 * @returns Objeto `queryOptions` compatível com `useQuery`.
 */
export function cliAccessStatusQueryOptions(enabled: boolean) {
  return queryOptions({
    queryKey: cliKeys.status(),
    queryFn: ({ signal }) => cliService.getAccessStatus(signal),
    enabled,
    refetchInterval: enabled ? 3000 : false,
  });
}
