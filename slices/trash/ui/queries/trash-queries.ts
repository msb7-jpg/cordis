/**
 * @module slices/trash/ui/queries/trash-queries
 * @description Factories de queries e mutations TanStack Query v5 para a Lixeira recuperável.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { trashService } from '../services/trash-service';

/** Chaves hierárquicas de cache da fatia `trash`. */
const trashKeys = {
  all: ['trash'] as const,
  list: () => [...trashKeys.all, 'list'] as const,
};

/**
 * Consulta a lista de itens na lixeira quando o modal está visível.
 *
 * @param enabled - Habilita a busca automática apenas enquanto o modal estiver aberto.
 * @returns Resultado da query TanStack com a lista de itens da lixeira.
 */
export function useTrashListQuery(enabled: boolean) {
  return useQuery({
    queryKey: trashKeys.list(),
    queryFn: ({ signal }) => trashService.listItems(signal),
    enabled,
    staleTime: 0,
    refetchOnMount: 'always',
  });
}

/**
 * Mutation para restaurar um item da lixeira e atualizar o cache local.
 *
 * @returns Instância da mutation de restauração.
 */
export function useRestoreTrashItemMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) => trashService.restoreItem(itemId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: trashKeys.all });
      await queryClient.invalidateQueries({ queryKey: ['media'] });
      await queryClient.invalidateQueries({ queryKey: ['pptx'] });
      await queryClient.invalidateQueries({ queryKey: ['automation'] });
    },
  });
}

/**
 * Mutation para excluir permanentemente um item da lixeira.
 *
 * @returns Instância da mutation de exclusão permanente.
 */
export function useDeleteTrashItemMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) => trashService.removePermanently(itemId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: trashKeys.all });
    },
  });
}

/**
 * Mutation para esvaziar completamente a lixeira.
 *
 * @returns Instância da mutation para esvaziar a lixeira.
 */
export function useEmptyTrashMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => trashService.emptyTrash(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: trashKeys.all });
    },
  });
}
