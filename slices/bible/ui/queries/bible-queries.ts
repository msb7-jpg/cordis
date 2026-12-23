/**
 * @module slices/bible/ui/queries/bible-queries
 * @description Definições de queryOptions e hooks reativos para o motor bíblico.
 */

import { queryOptions, useQuery } from '@tanstack/react-query';
import { bibleKeys } from './bible-query-keys';
import { bibleService } from '../services/bible-service';

/**
 * Retorna as queryOptions para lookup de referências bíblicas (ex: "jo 3 16").
 *
 * @param reference - Referência digitada.
 * @param version - Versão da Bíblia (default: ACF).
 * @returns Configuração reutilizável do TanStack Query.
 */
export function bibleLookupQueryOptions(reference: string, version = 'ACF') {
  const cleanRef = reference.trim();
  return queryOptions({
    queryKey: bibleKeys.lookup(cleanRef, version),
    queryFn: ({ signal }) => bibleService.lookup(cleanRef, version, signal),
    enabled: Boolean(cleanRef.length >= 3),
    staleTime: 60 * 1000,
  });
}

/**
 * Hook para consulta pontual de referências bíblicas.
 *
 * @param reference - Texto digitado da referência.
 * @param version - Tradução bíblica.
 * @param enabled - Se a busca está habilitada.
 * @returns Resultado da consulta.
 */
export function useBibleLookupQuery(reference: string, version = 'ACF', enabled = true) {
  const cleanRef = reference.trim();
  return useQuery({
    ...bibleLookupQueryOptions(cleanRef, version),
    enabled: enabled && cleanRef.length >= 3,
  });
}

/**
 * Hook para pesquisa textual de versículos por palavra-chave.
 *
 * @param query - Termo a buscar.
 * @param limit - Limite de versículos.
 * @param version - Versão bíblica.
 * @param enabled - Se a busca deve executar.
 * @returns Resultado da pesquisa FTS5.
 */
export function useBibleSearchQuery(query: string, limit = 25, version = 'ACF', enabled = true) {
  const cleanQuery = query.trim();
  return useQuery({
    queryKey: bibleKeys.search(cleanQuery, limit, version),
    queryFn: ({ signal }) => bibleService.search(cleanQuery, limit, version, signal),
    enabled: enabled && cleanQuery.length >= 2,
    staleTime: 30 * 1000,
  });
}

/**
 * Hook para sugestões inteligentes em tempo real (livros compatíveis + versículos + lookup).
 *
 * @param query - Texto digitado na busca unificada.
 * @param version - Tradução bíblica.
 * @param limit - Quantidade máxima de versículos.
 * @param bookNumber - Número canônico opcional selecionado para desambiguação.
 * @returns Resultado da consulta progressiva.
 */
export function useBibleSuggestQuery(query: string, version = 'ACF', limit = 25, bookNumber?: number) {
  const cleanQuery = query.trim();
  return useQuery({
    queryKey: bibleKeys.suggest(cleanQuery, limit, version, bookNumber),
    queryFn: ({ signal }) => bibleService.suggest(cleanQuery, version, limit, signal, bookNumber),
    enabled: cleanQuery.length >= 1,
    staleTime: 20 * 1000,
  });
}

/**
 * Hook para listar os 66 livros instalados da tradução selecionada.
 *
 * @param version - Tradução bíblica.
 * @returns Lista ordenada de livros com contagem de capítulos.
 */
export function useBibleBooksQuery(version = 'ACF') {
  return useQuery({
    queryKey: bibleKeys.books(version),
    queryFn: ({ signal }) => bibleService.listBooks(version, signal),
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Hook para listar as traduções bíblicas instaladas localmente.
 *
 * @returns Lista de versões instaladas.
 */
export function useBibleVersionsQuery() {
  return useQuery({
    queryKey: bibleKeys.versions(),
    queryFn: ({ signal }) => bibleService.listVersions(signal),
    staleTime: 5 * 60 * 1000,
  });
}
