/**
 * @module slices/navigation/ui/queries/settings-queries
 * @description Query options e hooks TanStack Query v5 para `settings.json` (JSONC) e schema.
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
  raw: () => [...settingsKeys.all, 'raw'] as const,
  schema: () => [...settingsKeys.all, 'schema'] as const,
};

/**
 * Lê as configurações globais persistidas no daemon com fallback imediato para os padrões.
 *
 * @returns Query contendo `settings.json`.
 */
export function useSettingsQuery() {
  return useQuery(
    queryOptions<CordisSettings>({
      queryKey: settingsKeys.global(),
      queryFn: ({ signal }) => settingsService.getSettings(signal),
      initialData: DEFAULT_CORDIS_SETTINGS,
      staleTime: 30_000,
    }),
  );
}

/**
 * Seleciona apenas um subconjunto de `settings.json` para evitar re-renders quando outras seções mudam.
 *
 * @param selector - Função seletora estável sobre `CordisSettings`.
 * @returns Query com o valor selecionado.
 */
export function useSettingsSelect<TSelected>(selector: (settings: CordisSettings) => TSelected) {
  return useQuery({
    queryKey: settingsKeys.global(),
    queryFn: ({ signal }) => settingsService.getSettings(signal),
    initialData: DEFAULT_CORDIS_SETTINGS,
    staleTime: 30_000,
    select: selector,
    notifyOnChangeProps: ['data'],
  });
}

/**
 * Lê o texto JSONC bruto de `settings.json` para edição fiel com comentários no Monaco.
 *
 * @param enabled - Controla quando buscar o conteúdo (ex.: modal aberto).
 * @returns Query contendo o texto bruto JSONC.
 */
export function useSettingsRawQuery(enabled: boolean) {
  return useQuery(
    queryOptions<string>({
      queryKey: settingsKeys.raw(),
      queryFn: ({ signal }) => settingsService.getRawSettings(signal),
      enabled,
      staleTime: 0,
    }),
  );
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

function mergeSettingsPatch(current: CordisSettings, patch: CordisSettingsPatch): CordisSettings {
  return {
    ...current,
    topbar: patch.topbar ? { ...current.topbar, ...patch.topbar } : current.topbar,
    liveStrip: patch.liveStrip ? { ...current.liveStrip, ...patch.liveStrip } : current.liveStrip,
    editor: patch.editor ? { ...current.editor, ...patch.editor } : current.editor,
    cli: patch.cli ? { ...current.cli, ...patch.cli } : current.cli,
    bible: patch.bible ? { ...current.bible, ...patch.bible } : current.bible,
  };
}

/**
 * Mutação para atualizar parcialmente `settings.json` (preservando comentários) com atualização otimista instantânea.
 *
 * @returns Mutação TanStack Query.
 */
export function useUpdateSettingsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: settingsKeys.global(),
    mutationFn: (patch: CordisSettingsPatch) => settingsService.updateSettings(patch),
    onMutate: async patch => {
      const previous = queryClient.getQueryData<CordisSettings>(settingsKeys.global());
      if (previous) {
        queryClient.setQueryData<CordisSettings>(settingsKeys.global(), mergeSettingsPatch(previous, patch));
      }
      if (queryClient.isFetching({ queryKey: settingsKeys.global() }) > 0) {
        await queryClient.cancelQueries({ queryKey: settingsKeys.global() });
      }
      return { previous };
    },
    onError: (_error, _patch, context) => {
      if (context?.previous && queryClient.isMutating({ mutationKey: settingsKeys.global() }) === 1) {
        queryClient.setQueryData(settingsKeys.global(), context.previous);
      }
    },
    onSuccess: updated => {
      if (queryClient.isMutating({ mutationKey: settingsKeys.global() }) === 1) {
        const current = queryClient.getQueryData<CordisSettings>(settingsKeys.global());
        if (!current || JSON.stringify(current) !== JSON.stringify(updated)) {
          queryClient.setQueryData(settingsKeys.global(), updated);
        }
      }
      void queryClient.invalidateQueries({ queryKey: settingsKeys.raw() });
    },
  });
}

/**
 * Mutação para salvar o conteúdo JSONC bruto de `settings.json` a partir do editor Monaco.
 *
 * @returns Mutação TanStack Query.
 */
export function useSaveRawSettingsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (content: string) => settingsService.saveRawSettings(content),
    onSuccess: result => {
      queryClient.setQueryData(settingsKeys.global(), result.settings);
      queryClient.setQueryData(settingsKeys.raw(), result.content);
      void queryClient.invalidateQueries({ queryKey: ['cli'] });
    },
  });
}
