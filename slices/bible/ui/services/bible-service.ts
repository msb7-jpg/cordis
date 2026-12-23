/**
 * @module slices/bible/ui/services/bible-service
 * @description Serviço de rede para lookup de referências, livros, capítulos, sugestões inteligentes e downloads bíblicos.
 */

import { z } from 'zod';
import { httpClient } from '@ui/core/network/http-client';
import {
  AvailableBibleDownloadItemSchema,
  BibleBookSummarySchema,
  BibleLookupResponseSchema,
  BibleSearchResultSchema,
  BibleSuggestResponseSchema,
  BibleVersionSummarySchema,
  type AvailableBibleDownloadItem,
  type BibleBookSummary,
  type BibleLookupResponse,
  type BibleSearchResult,
  type BibleSuggestResponse,
  type BibleVersionSummary,
} from '../../contracts/bible-contracts';

export const bibleService = {
  /**
   * Tenta resolver uma referência bíblica com suporte opcional a 2ª versão (Dual Version).
   *
   * @param reference - Texto digitado da referência bíblica.
   * @param version - Tradução bíblica principal (padrão: ACF).
   * @param signal - AbortSignal para cancelamento da requisição.
   * @param dualVersion - Segunda tradução opcional para tela dividida (RF-14).
   * @param bookNumber - Número canônico opcional para desambiguação explícita.
   * @returns Objeto BibleLookupResponse ou null se inválida.
   */
  async lookup(
    reference: string,
    version = 'ACF',
    signal?: AbortSignal,
    dualVersion?: string,
    bookNumber?: number,
  ): Promise<BibleLookupResponse | null> {
    if (!reference.trim()) return null;
    try {
      return await httpClient.get<BibleLookupResponse>('/api/bible/lookup', {
        searchParams: {
          ref: reference.trim(),
          version,
          dualVersion: dualVersion || undefined,
          book: bookNumber,
        },
        signal,
        schema: BibleLookupResponseSchema,
      });
    } catch {
      return null;
    }
  },

  /**
   * Alias semântico para lookup de referência bíblica.
   *
   * @param reference - Texto digitado da referência bíblica.
   * @param version - Tradução bíblica desejada.
   * @returns Resposta validada ou null.
   */
  async lookupReference(reference: string, version = 'ACF'): Promise<BibleLookupResponse | null> {
    return this.lookup(reference, version);
  },

  /**
   * Executa busca textual FTS5 em todo o texto das Escrituras.
   *
   * @param query - Palavra-chave ou frase a buscar.
   * @param limit - Quantidade máxima de versículos.
   * @param version - Versão bíblica para a pesquisa.
   * @param signal - Sinal de cancelamento.
   * @returns Lista de versículos com snippets destacados.
   */
  async search(query: string, limit = 25, version = 'ACF', signal?: AbortSignal): Promise<BibleSearchResult[]> {
    if (!query.trim()) return [];
    return httpClient.get<BibleSearchResult[]>('/api/bible/search', {
      searchParams: { q: query.trim(), limit, version },
      signal,
      schema: z.array(BibleSearchResultSchema),
    });
  },

  /**
   * Lista os 66 livros bíblicos com contagem de capítulos para navegação guiada.
   *
   * @param version - Tradução bíblica.
   * @param signal - Sinal de cancelamento.
   * @returns Lista de livros disponíveis.
   */
  async listBooks(version = 'ACF', signal?: AbortSignal): Promise<BibleBookSummary[]> {
    return httpClient.get<BibleBookSummary[]>('/api/bible/books', {
      searchParams: { version },
      signal,
      schema: z.array(BibleBookSummarySchema),
    });
  },

  /**
   * Carrega todos os versículos de um livro e capítulo no formato `BibleLookupResponse`.
   *
   * @param bookNumber - Número canônico do livro (1–66).
   * @param chapter - Número do capítulo.
   * @param version - Tradução principal.
   * @param dualVersion - Tradução secundária opcional.
   * @param signal - Sinal de cancelamento.
   * @returns Resposta completa do capítulo.
   */
  async getChapter(
    bookNumber: number,
    chapter: number,
    version = 'ACF',
    dualVersion?: string,
    signal?: AbortSignal,
  ): Promise<BibleLookupResponse> {
    return httpClient.get<BibleLookupResponse>('/api/bible/chapter', {
      searchParams: { book: bookNumber, chapter, version, dualVersion: dualVersion || undefined },
      signal,
      schema: BibleLookupResponseSchema,
    });
  },

  /**
   * Sugere livros compatíveis e versículos em tempo real para buscas parciais, referências e termos.
   *
   * @param query - Texto parcial digitado pelo usuário.
   * @param version - Tradução bíblica.
   * @param limit - Máximo de versículos retornados.
   * @param signal - Sinal de cancelamento.
   * @param bookNumber - Número canônico opcional para desambiguação explícita.
   * @returns Sugestões estruturadas.
   */
  async suggest(
    query: string,
    version = 'ACF',
    limit = 25,
    signal?: AbortSignal,
    bookNumber?: number,
  ): Promise<BibleSuggestResponse> {
    return httpClient.get<BibleSuggestResponse>('/api/bible/suggest', {
      searchParams: { q: query.trim(), version, limit, book: bookNumber },
      signal,
      schema: BibleSuggestResponseSchema,
    });
  },

  /**
   * Obtém a lista de versões e traduções bíblicas instaladas localmente no SQLite.
   *
   * @param signal - Sinal de cancelamento.
   * @returns Lista de versões bíblicas ativas.
   */
  async listVersions(signal?: AbortSignal): Promise<BibleVersionSummary[]> {
    return httpClient.get<BibleVersionSummary[]>('/api/bible/versions', {
      signal,
      schema: z.array(BibleVersionSummarySchema),
    });
  },

  /**
   * Lista o catálogo completo de versões bíblicas disponíveis para download/instalação (RF-17).
   *
   * @param signal - Sinal de cancelamento.
   * @returns Catálogo com status de instalação.
   */
  async listAvailableDownloads(signal?: AbortSignal): Promise<AvailableBibleDownloadItem[]> {
    return httpClient.get<AvailableBibleDownloadItem[]>('/api/bible/downloads', {
      signal,
      schema: z.array(AvailableBibleDownloadItemSchema),
    });
  },

  /**
   * Instala uma nova tradução bíblica em tempo de execução sem reiniciar a aplicação (RF-17).
   *
   * @param versionId - Sigla da versão.
   * @param versionName - Nome opcional da versão.
   * @returns Dados da versão instalada.
   */
  async installVersion(versionId: string, versionName?: string): Promise<AvailableBibleDownloadItem> {
    return httpClient.post<AvailableBibleDownloadItem>(
      '/api/bible/downloads/install',
      { versionId, versionName },
      { schema: AvailableBibleDownloadItemSchema },
    );
  },

  /**
   * Remove uma tradução bíblica instalada.
   *
   * @param versionId - Sigla da versão a desinstalar.
   * @returns Catálogo atualizado.
   */
  async removeVersion(versionId: string): Promise<AvailableBibleDownloadItem[]> {
    return httpClient.delete<AvailableBibleDownloadItem[]>(`/api/bible/downloads/${encodeURIComponent(versionId)}`, {
      schema: z.array(AvailableBibleDownloadItemSchema),
    });
  },
};
