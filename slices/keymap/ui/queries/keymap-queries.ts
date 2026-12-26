/**
 * @module slices/keymap/ui/queries/keymap-queries
 * @description Hooks TanStack Query v5 para leitura, edição JSONC e restauração de `keybindings.json`.
 */

import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { keymapService } from '../services/keymap-service';

const keymapKeys = {
  all: ['keymap'] as const,
  raw: () => [...keymapKeys.all, 'raw'] as const,
  schema: () => [...keymapKeys.all, 'schema'] as const,
};

/**
 * Lê o texto JSONC bruto de `keybindings.json` preservando comentários do usuário.
 *
 * @param enabled - Controla quando buscar o conteúdo (ex.: aba ativa).
 * @returns Query contendo o texto bruto JSONC.
 */
export function useKeymapRawQuery(enabled: boolean) {
  return useQuery(
    queryOptions<string>({
      queryKey: keymapKeys.raw(),
      queryFn: ({ signal }) => keymapService.getRawKeymap(signal),
      enabled,
      staleTime: 0,
    }),
  );
}

/**
 * Obtém o JSON Schema de `keybindings.json` para validação e autocomplete no Monaco.
 *
 * @param enabled - Controla quando buscar o schema.
 * @returns Query contendo o JSON Schema Draft 2020-12.
 */
export function useKeymapSchemaQuery(enabled: boolean) {
  return useQuery(
    queryOptions<Record<string, unknown>>({
      queryKey: keymapKeys.schema(),
      queryFn: ({ signal }) => keymapService.getKeymapSchema(signal),
      enabled,
      staleTime: Infinity,
    }),
  );
}

/**
 * Mutação para salvar o conteúdo JSONC bruto de `keybindings.json`.
 *
 * @returns Mutação TanStack Query.
 */
export function useSaveRawKeymapMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (content: string) => keymapService.saveRawKeymap(content),
    onSuccess: result => {
      queryClient.setQueryData(keymapKeys.raw(), result.content);
      void queryClient.invalidateQueries({ queryKey: keymapKeys.all });
    },
  });
}

/**
 * Mutação para restaurar `keybindings.json` para o padrão de fábrica.
 *
 * @returns Mutação TanStack Query.
 */
export function useResetKeymapMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => keymapService.resetKeymap(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: keymapKeys.all });
    },
  });
}
