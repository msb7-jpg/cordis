/**
 * @module slices/media/ui/queries/media-queries
 * @description Definições de queryOptions e hooks TanStack Query v5 para leitura do catálogo de mídias e pastas isoladas.
 */

import { queryOptions, useQuery } from '@tanstack/react-query';
import type { MediaItem, MediaScope, MediaType } from '../../contracts/media-contracts';
import { mediaService } from '../services/media-service';

interface MediaCatalogSnapshot {
  items: MediaItem[];
  folders: string[];
}

/**
 * Fábrica hierárquica de chaves de cache para consultas de mídia e fundos de tema.
 */
export const mediaQueryKeys = {
  all: ['media'] as const,
  catalog: (category?: MediaType, scope: MediaScope = 'MEDIA') =>
    ['media', 'catalog', scope, category ?? 'ALL'] as const,
};

/**
 * Opções TanStack Query v5 reutilizáveis para leitura e prefetch do catálogo de mídias por categoria.
 *
 * @param activeCategory - Categoria isolada (`IMAGE`, `VIDEO`, `AUDIO`) ou undefined para todas.
 * @param scope - Escopo lógico (`MEDIA` por padrão para abas de culto).
 * @returns Objeto de opções compatível com `useQuery` e `queryClient.prefetchQuery`.
 */
export function mediaCatalogQueryOptions(activeCategory?: MediaType, scope: MediaScope = 'MEDIA') {
  return queryOptions<MediaCatalogSnapshot>({
    queryKey: mediaQueryKeys.catalog(activeCategory, scope),
    queryFn: async ({ signal }) => {
      const [items, folders] = await Promise.all([
        mediaService.listMedia(activeCategory, signal, scope),
        scope === 'MEDIA' ? mediaService.listFolders(activeCategory, signal) : Promise.resolve([]),
      ]);
      return { items, folders };
    },
    staleTime: 15_000,
  });
}

/**
 * Hook TanStack Query v5 para carregar itens e subpastas isoladas de mídia com cache por escopo e categoria.
 *
 * @param activeCategory - Categoria isolada (`IMAGE`, `VIDEO`, `AUDIO`) ou undefined para todas.
 * @param scope - Escopo lógico (`MEDIA` por padrão para abas de culto).
 * @returns Resultado tipado da consulta `useQuery`.
 */
export function useMediaCatalogQuery(activeCategory?: MediaType, scope: MediaScope = 'MEDIA') {
  return useQuery(mediaCatalogQueryOptions(activeCategory, scope));
}
