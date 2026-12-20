/**
 * @module slices/pptx/ui/queries/pptx-queries
 * @description Definições de queryOptions e hooks TanStack Query v5 para apresentações PPTX/PDF e capacidades de renderização.
 */

import { queryOptions, useQuery } from '@tanstack/react-query';
import type { PptxPresentation, PptxRenderCapabilities } from '../../contracts/pptx-contracts';
import { pptxService } from '../services/pptx-service';

interface PptxCatalogSnapshot {
  decks: PptxPresentation[];
  folders: string[];
}

/**
 * Fábrica hierárquica de chaves de cache para consultas de apresentações PPTX/PDF.
 */
export const pptxQueryKeys = {
  all: ['pptx'] as const,
  catalog: () => ['pptx', 'catalog'] as const,
  decks: () => ['pptx', 'decks'] as const,
  capabilities: () => ['pptx', 'capabilities'] as const,
};

function pptxCatalogQueryOptions() {
  return queryOptions<PptxCatalogSnapshot>({
    queryKey: pptxQueryKeys.catalog(),
    queryFn: async ({ signal }) => {
      const [decks, folders] = await Promise.all([pptxService.listAll(signal), pptxService.listFolders(signal)]);
      return { decks, folders };
    },
    staleTime: 15_000,
  });
}

/**
 * Hook TanStack Query v5 para carregar apresentações e subpastas do painel de arquivos.
 *
 * @returns Resultado tipado da consulta `useQuery`.
 */
export function usePptxCatalogQuery() {
  return useQuery(pptxCatalogQueryOptions());
}

/**
 * Hook TanStack Query v5 para listar apenas os decks PPTX/PDF (ex.: modal).
 *
 * @param enabled - Controla quando a consulta deve ser disparada.
 * @returns Resultado tipado da consulta `useQuery`.
 */
export function usePptxDecksQuery(enabled = true) {
  return useQuery({
    queryKey: pptxQueryKeys.decks(),
    queryFn: ({ signal }) => pptxService.listAll(signal),
    enabled,
    staleTime: 15_000,
  });
}

/**
 * Hook TanStack Query v5 para consultar os motores de renderização PPTX disponíveis no daemon.
 *
 * @param enabled - Controla quando a consulta deve ser disparada.
 * @returns Resultado tipado contendo `PptxRenderCapabilities`.
 */
export function usePptxCapabilitiesQuery(enabled = true) {
  return useQuery<PptxRenderCapabilities>({
    queryKey: pptxQueryKeys.capabilities(),
    queryFn: ({ signal }) => pptxService.getCapabilities(signal),
    enabled,
    staleTime: 60_000,
  });
}
