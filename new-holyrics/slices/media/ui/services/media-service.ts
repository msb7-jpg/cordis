/**
 * @module @slices/media/ui/services/media-service
 * @description Serviço cliente HTTP tipado (Ky + Zod v4) para catálogo isolado de mídias, pastas e ações no SO.
 */

import { z } from 'zod'
import { httpClient, rawKy } from '@ui/core/network/http-client'
import { MediaItemSchema, type MediaItem, type MediaType } from '../../contracts/media-contracts'

export const mediaService = {
  /**
   * Lista itens do catálogo de mídias, opcionalmente filtrados por tipo.
   *
   * @param type - Categoria opcional (`IMAGE`, `VIDEO`, `AUDIO`).
   * @param signal - Sinal de cancelamento opcional.
   * @returns Lista de itens de mídia validados.
   */
  async listMedia(type?: MediaType, signal?: AbortSignal): Promise<MediaItem[]> {
    return httpClient.get('/api/media', {
      searchParams: type ? { type } : undefined,
      signal,
      schema: z.array(MediaItemSchema),
    })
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
    })
  },

  /**
   * Faz upload multipart de um arquivo para a pasta/categoria informada.
   *
   * @param file - Arquivo selecionado pelo usuário.
   * @param folder - Subpasta relativa de destino.
   * @param type - Categoria isolada de destino.
   * @returns Item de mídia recém-criado.
   */
  async uploadFile(file: File, folder = '', type?: MediaType): Promise<MediaItem> {
    const formData = new FormData()
    formData.append('file', file)
    if (folder) formData.append('folder', folder)
    if (type) formData.append('type', type)

    const response = await rawKy.post('api/media/upload', {
      body: formData,
      throwHttpErrors: false,
    })
    const payload = (await response.json()) as { ok: boolean; data?: MediaItem; error?: string }
    if (!response.ok || !payload.ok || !payload.data) {
      throw new Error(payload.error || 'Falha ao enviar arquivo de mídia')
    }
    return MediaItemSchema.parse(payload.data)
  },

  /**
   * Cria uma nova subpasta isolada para a categoria informada.
   *
   * @param path - Caminho relativo da nova pasta.
   * @param type - Categoria proprietária (`IMAGE`, `VIDEO`, `AUDIO`).
   * @returns Objeto contendo o caminho criado.
   */
  async createFolder(path: string, type: MediaType): Promise<{ path: string }> {
    return httpClient.post('/api/media/folders', { path, type })
  },

  /**
   * Renomeia uma subpasta dentro da categoria informada.
   *
   * @param folderPath - Caminho relativo atual.
   * @param newName - Novo nome da pasta.
   * @param type - Categoria proprietária.
   * @returns Novo caminho relativo.
   */
  async renameFolder(
    folderPath: string,
    newName: string,
    type: MediaType,
  ): Promise<{ path: string }> {
    return httpClient.post('/api/media/rename', { folderPath, newName, type })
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
    })
  },

  /**
   * Renomeia um item de mídia no catálogo e no disco.
   *
   * @param itemId - ID do item.
   * @param newName - Novo nome desejado.
   * @returns Item atualizado.
   */
  async renameItem(itemId: string, newName: string): Promise<MediaItem> {
    return httpClient.post(
      '/api/media/rename',
      { itemId, newName },
      { schema: MediaItemSchema },
    )
  },

  /**
   * Move múltiplos itens de mídia para outra pasta dentro da mesma categoria.
   *
   * @param itemIds - Lista de IDs selecionados.
   * @param targetFolder - Pasta de destino (`''` para raiz).
   * @returns Catálogo atualizado após movimentação.
   */
  async moveItems(itemIds: string[], targetFolder: string): Promise<MediaItem[]> {
    return httpClient.post(
      '/api/media/move',
      { itemIds, targetFolder },
      { schema: z.array(MediaItemSchema) },
    )
  },

  /**
   * Remove um único item de mídia.
   *
   * @param itemId - ID do item.
   * @returns ID removido.
   */
  async deleteItem(itemId: string): Promise<{ deletedId: string }> {
    return httpClient.delete(`/api/media/${encodeURIComponent(itemId)}`)
  },

  /**
   * Remove múltiplos itens de mídia em lote.
   *
   * @param itemIds - Lista de IDs a excluir.
   * @returns Total removido.
   */
  async deleteBatch(itemIds: string[]): Promise<{ deletedCount: number }> {
    return httpClient.post('/api/media/delete-batch', { itemIds })
  },

  /**
   * Reescaneia os diretórios de mídia em disco.
   *
   * @param type - Categoria opcional a filtrar na resposta.
   * @returns Lista de itens e pastas atualizadas.
   */
  async rescan(type?: MediaType): Promise<{ items: MediaItem[]; folders: string[] }> {
    return httpClient.post('/api/media/rescan', { type })
  },

  /**
   * Abre a pasta local correspondente no explorador nativo do sistema operacional.
   *
   * @param folder - Subpasta relativa atual.
   * @param type - Categoria isolada.
   * @returns Caminho absoluto aberto.
   */
  async openLocalFolder(folder?: string, type?: MediaType): Promise<{ path: string }> {
    return httpClient.post('/api/media/open-folder', { folder: folder || undefined, type })
  },

  /**
   * Revela e seleciona o arquivo de mídia no explorador de arquivos do sistema operacional.
   *
   * @param itemId - ID do item de mídia.
   * @returns Caminho do arquivo revelado.
   */
  async revealFile(itemId: string): Promise<{ path: string }> {
    return httpClient.post('/api/media/reveal-file', { itemId })
  },
}
