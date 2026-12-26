/**
 * @module slices/navigation/ui/queries/settings-queries
 * @description Query options e hooks TanStack Query v5 para o arquivo global `settings.json`.
 */

import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DEFAULT_CORDIS_SETTINGS,
  type CordisSettings,
  type CordisSettingsPatch,
} from '../../contracts/settings-contracts';
import { settingsService } from '../services/settings-service';

/** Chaves hierárquicas de cache para configurações globais. */
const settingsKeys = {
  all: ['settings'] as const,
  global: () => [...settingsKeys.all, 'global'] as const,
  schema: () => [...settingsKeys.all, 'schema'] as const,
};

/**
 * Opções de consulta TanStack Query para leitura de `settings.json`.
 *
 * @returns Objeto de configuração `queryOptions`.
 */
function settingsQueryOptions() {
  return queryOptions<CordisSettings>({
    queryKey: settingsKeys.global(),
    queryFn: ({ signal }) => settingsService.getSettings(signal),
    initialData: DEFAULT_CORDIS_SETTINGS,
    staleTime: 30_000,
  });
}

/**
 * Lê as configurações globais persistidas no daemon com fallback imediato para os padrões.
 *
 * @returns Query contendo `settings.json`.
 */
export function useSettingsQuery() {
  return useQuery(settingsQueryOptions());
}

/**
 * Obtém o JSON Schema de `settings.json` servido pelo daemon para autocomplete e diagnóstico no editor.
 *
 * @param enabled - Controla quando a busca do schema deve ser disparada (ex.: modal aberto).
 * @returns Query contendo o JSON Schema Draft 2020-12.
 */
export function useSettingsSchemaQuery(enabled: boolean) {
  return useQuery(
    queryOptions<Record<string, unknown>>({
      queryKey: settingsKeys.schema(),
      queryFn: ({ signal }) => settingsService.getSettingsSchema(signal),
      enabled,
      staleTime: Infinity,
    }),
  );
}

/**
 * Mutação para atualizar parcialmente `settings.json` mantendo o cache sincronizado.
 *
 * @returns Mutação TanStack Query.
 */
export function useUpdateSettingsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patch: CordisSettingsPatch) => settingsService.updateSettings(patch),
    onSuccess: updated => {
      queryClient.setQueryData(settingsKeys.global(), updated);
    },
  });
}
