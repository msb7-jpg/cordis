/**
 * @module slices/media/ui/queries/media-queries
 * @description Definições de queryOptions e hooks TanStack Query v5 para leitura do catálogo de mídias e pastas.
 */

import { queryOptions, useQuery } from '@tanstack/react-query';
import type { MediaItem, MediaType } from '../../contracts/media-contracts';
import { mediaService } from '../services/media-service';

interface MediaCatalogSnapshot {
  items: MediaItem[];
  folders: string[];
}

/**
 * Fábrica hierárquica de chaves de cache para consultas de mídia.
 */
export const mediaQueryKeys = {
  all: ['media'] as const,
  catalog: (category?: MediaType) => ['media', 'catalog', category ?? 'ALL'] as const,
};

function mediaCatalogQueryOptions(activeCategory?: MediaType) {
  return queryOptions<MediaCatalogSnapshot>({
    queryKey: mediaQueryKeys.catalog(activeCategory),
    queryFn: async ({ signal }) => {
      const [items, folders] = await Promise.all([
        mediaService.listMedia(activeCategory, signal),
        mediaService.listFolders(activeCategory, signal),
      ]);
      return { items, folders };
    },
    staleTime: 15_000,
  });
}

/**
 * Hook TanStack Query v5 para carregar itens e subpastas isoladas de mídia com cache por categoria.
 *
 * @param activeCategory - Categoria isolada (`IMAGE`, `VIDEO`, `AUDIO`) ou undefined para todas.
 * @returns Resultado tipado da consulta `useQuery`.
 */
export function useMediaCatalogQuery(activeCategory?: MediaType) {
  return useQuery(mediaCatalogQueryOptions(activeCategory));
}
