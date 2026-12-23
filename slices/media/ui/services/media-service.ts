/**
 * @module slices/media/ui/services/media-service
 * @description Serviço cliente HTTP tipado (Ky + Zod v4) para catálogo isolado de mídias, pastas e ações no SO.
 */

import { z } from 'zod';
import { httpClient, rawKy } from '@ui/core/network/http-client';
import {
  MediaItemSchema,
  MediaPlayerStateSchema,
  type BackgroundMediaScope,
  type MediaItem,
  type MediaPlayerState,
  type MediaScope,
  type MediaType,
} from '../../contracts/media-contracts';

export const mediaService = {
  /**
   * Lista itens do catálogo de mídias, opcionalmente filtrados por tipo e escopo.
   *
   * @param type - Categoria opcional (`IMAGE`, `VIDEO`, `AUDIO`).
   * @param signal - Sinal de cancelamento opcional.
   * @param scope - Escopo lógico (`MEDIA`, `WORSHIP_BG`, `BIBLE_BG`).
   * @returns Lista de itens de mídia validados.
   */
  async listMedia(type?: MediaType, signal?: AbortSignal, scope?: MediaScope): Promise<MediaItem[]> {
    const searchParams: Record<string, string> = {};
    if (type) searchParams.type = type;
    if (scope) searchParams.scope = scope;
    return httpClient.get('/api/media', {
      searchParams: Object.keys(searchParams).length > 0 ? searchParams : undefined,
      signal,
      schema: z.array(MediaItemSchema),
    });
  },

  /**
   * Lista subpastas isoladas da categoria de mídia informada.
   *
   * @param type - Categoria (`IMAGE`, `VIDEO`, `AUDIO`).
   * @param signal - Sinal de cancelamento opcional.
   * @returns Lista de caminhos relativos de subpastas.
   */
  async listFolders(type?: MediaType, signal?: AbortSignal): Promise<string[]> {
    return httpClient.get('/api/media/folders', {
      searchParams: type ? { type } : undefined,
      signal,
      schema: z.array(z.string()),
    });
  },

  /**
   * Faz upload multipart de um arquivo para a pasta/categoria/escopo informado.
   *
   * @param file - Arquivo selecionado pelo usuário.
   * @param folder - Subpasta relativa de destino.
   * @param type - Categoria isolada de destino.
   * @param scope - Escopo lógico (`MEDIA`, `WORSHIP_BG`, `BIBLE_BG`).
   * @returns Item de mídia recém-criado.
   */
  async uploadFile(file: File, folder = '', type?: MediaType, scope: MediaScope = 'MEDIA'): Promise<MediaItem> {
    const formData = new FormData();
    formData.append('file', file);
    if (folder) formData.append('folder', folder);
    if (type) formData.append('type', type);
    formData.append('scope', scope);

    const response = await rawKy.post('api/media/upload', {
      body: formData,
      throwHttpErrors: false,
    });
    const payload = (await response.json()) as { ok: boolean; data?: MediaItem; error?: string };
    if (!response.ok || !payload.ok || !payload.data) {
      throw new Error(payload.error || 'Falha ao enviar arquivo de mídia');
    }
    return MediaItemSchema.parse(payload.data);
  },

  /**
   * Copia uma imagem ou vídeo de culto para uma biblioteca isolada de fundo de tema.
   *
   * @param itemId - ID da mídia de origem.
   * @param targetScope - Escopo de destino (`WORSHIP_BG` ou `BIBLE_BG`).
   * @returns Item copiado na biblioteca de fundos.
   */
  async copyToScope(itemId: string, targetScope: BackgroundMediaScope): Promise<MediaItem> {
    return httpClient.post('/api/media/copy-to-scope', { itemId, targetScope }, { schema: MediaItemSchema });
  },

  /**
   * Cria uma nova subpasta isolada para a categoria informada.
   *
   * @param path - Caminho relativo da nova pasta.
   * @param type - Categoria proprietária (`IMAGE`, `VIDEO`, `AUDIO`).
   * @returns Objeto contendo o caminho criado.
   */
  async createFolder(path: string, type: MediaType): Promise<{ path: string }> {
    return httpClient.post('/api/media/folders', { path, type });
  },

  /**
   * Renomeia uma subpasta dentro da categoria informada.
   *
   * @param folderPath - Caminho relativo atual.
   * @param newName - Novo nome da pasta.
   * @param type - Categoria proprietária.
   * @returns Novo caminho relativo.
   */
  async renameFolder(folderPath: string, newName: string, type: MediaType): Promise<{ path: string }> {
    return httpClient.post('/api/media/rename', { folderPath, newName, type });
  },

  /**
   * Exclui uma subpasta dentro da categoria informada.
   *
   * @param folderPath - Caminho relativo da pasta.
   * @param type - Categoria proprietária.
   * @returns Resultado da exclusão.
   */
  async deleteFolder(folderPath: string, type: MediaType): Promise<{ path: string }> {
    return httpClient.delete('/api/media/folders', {
      searchParams: { path: folderPath, type },
    });
  },

  /**
   * Renomeia um item de mídia no catálogo e no disco.
   *
   * @param itemId - ID do item.
   * @param newName - Novo nome desejado.
   * @returns Item atualizado.
   */
  async renameItem(itemId: string, newName: string): Promise<MediaItem> {
    return httpClient.post('/api/media/rename', { itemId, newName }, { schema: MediaItemSchema });
  },

  /**
   * Move múltiplos itens de mídia para outra pasta dentro da mesma categoria.
   *
   * @param itemIds - Lista de IDs selecionados.
   * @param targetFolder - Pasta de destino (`''` para raiz).
   * @returns Catálogo atualizado após movimentação.
   */
  async moveItems(itemIds: string[], targetFolder: string): Promise<MediaItem[]> {
    return httpClient.post('/api/media/move', { itemIds, targetFolder }, { schema: z.array(MediaItemSchema) });
  },

  /**
   * Remove um único item de mídia.
   *
   * @param itemId - ID do item.
   * @returns ID removido.
   */
  async deleteItem(itemId: string): Promise<{ deletedId: string }> {
    return httpClient.delete(`/api/media/${encodeURIComponent(itemId)}`);
  },

  /**
   * Remove múltiplos itens de mídia em lote.
   *
   * @param itemIds - Lista de IDs a excluir.
   * @returns Total removido.
   */
  async deleteBatch(itemIds: string[]): Promise<{ deletedCount: number }> {
    return httpClient.post('/api/media/delete-batch', { itemIds });
  },

  /**
   * Reescaneia os diretórios de mídia e fundos em disco.
   *
   * @param type - Categoria opcional a filtrar na resposta.
   * @param scope - Escopo lógico opcional.
   * @returns Lista de itens e pastas atualizadas.
   */
  async rescan(type?: MediaType, scope?: MediaScope): Promise<{ items: MediaItem[]; folders: string[] }> {
    return httpClient.post('/api/media/rescan', { type, scope });
  },

  /**
   * Abre a pasta local correspondente no explorador nativo do sistema operacional.
   *
   * @param folder - Subpasta relativa atual.
   * @param type - Categoria isolada.
   * @param scope - Escopo lógico (`MEDIA`, `WORSHIP_BG`, `BIBLE_BG`).
   * @returns Caminho absoluto aberto.
   */
  async openLocalFolder(folder?: string, type?: MediaType, scope: MediaScope = 'MEDIA'): Promise<{ path: string }> {
    return httpClient.post('/api/media/open-folder', { folder: folder || undefined, type, scope });
  },

  /**
   * Revela e seleciona o arquivo de mídia no explorador de arquivos do sistema operacional.
   *
   * @param itemId - ID do item de mídia.
   * @returns Caminho do arquivo revelado.
   */
  async revealFile(itemId: string): Promise<{ path: string }> {
    return httpClient.post('/api/media/reveal-file', { itemId });
  },

  /**
   * Carrega o último estado persistido do player de mídia.
   *
   * @param signal - Sinal de cancelamento opcional.
   * @returns Estado validado do player de mídia.
   */
  async getPlayerState(signal?: AbortSignal): Promise<MediaPlayerState> {
    return httpClient.get('/api/media/player-state', { signal, schema: MediaPlayerStateSchema });
  },

  /**
   * Persiste atomicamente o estado do player de mídia no daemon.
   *
   * @param state - Snapshot atual do player a salvar.
   * @returns Estado validado confirmado pelo daemon.
   */
  async savePlayerState(state: MediaPlayerState): Promise<MediaPlayerState> {
    const response = await rawKy.put('api/media/player-state', {
      json: state,
      throwHttpErrors: false,
    });
    const payload = (await response.json()) as { ok: boolean; data?: MediaPlayerState; error?: string };
    if (!response.ok || !payload.ok || !payload.data) {
      throw new Error(payload.error || 'Falha ao salvar estado do player');
    }
    return MediaPlayerStateSchema.parse(payload.data);
  },
};
