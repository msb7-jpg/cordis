/**
 * @module slices/navigation/ui/queries/display-queries
 * @description Queries TanStack Query v5 para metadados de exibição e fontes instaladas no sistema operacional.
 */

import { queryOptions, useQuery } from '@tanstack/react-query';
import { displayService } from '../services/display-service';

const displayKeys = {
  all: ['display'] as const,
  systemFonts: () => [...displayKeys.all, 'system-fonts'] as const,
};

function systemFontsQueryOptions() {
  return queryOptions({
    queryKey: displayKeys.systemFonts(),
    queryFn: ({ signal }) => displayService.getSystemFonts(signal),
    staleTime: Infinity,
  });
}

/**
 * Consulta a lista cacheada de famílias tipográficas instaladas no sistema operacional.
 *
 * @param enabled - Controla quando disparar a busca (ex.: apenas enquanto o modal de Tema está aberto).
 * @returns Query TanStack contendo o array de nomes de fontes do SO.
 */
export function useSystemFontsQuery(enabled = true) {
  return useQuery({ ...systemFontsQueryOptions(), enabled });
}
