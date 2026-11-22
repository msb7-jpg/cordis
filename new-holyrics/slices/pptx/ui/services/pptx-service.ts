/**
 * @module @slices/pptx/ui/services/pptx-service
 * @description Serviço cliente HTTP para listagem, ingestão, pastas isoladas em `files/` e ações no SO (RF-21).
 */

import { z } from 'zod'
import { httpClient } from '@ui/core/network/http-client'
import { PptxPresentationSchema, type PptxPresentation } from '../../contracts/pptx-contracts'

/**
 * Converte um arquivo Blob/File do navegador para string Base64 sem estourar a pilha de argumentos.
 *
 * @param file - Arquivo selecionado pelo usuário.
 * @returns Conteúdo binário codificado em Base64.
 */
export async function encodeFileToBase64(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer()
  const bytes = new Uint8Array(arrayBuffer)
  let binaryStr = ''
  for (let index = 0; index < bytes.length; index++) {
    binaryStr += String.fromCharCode(bytes[index])
  }
  return btoa(binaryStr)
}

export const pptxService = {
  /**
   * Lista todas as apresentações PPTX e PDF disponíveis.
   *
   * @param signal - Sinal de cancelamento opcional.
   * @returns Lista de `PptxPresentation`.
   */
  async listAll(signal?: AbortSignal): Promise<PptxPresentation[]> {
    return httpClient.get('/api/pptx', {
      signal,
      schema: z.array(PptxPresentationSchema),
    })
  },

  /**
   * Ingere um arquivo `.pptx` ou `.pdf` gravando cópia em `assets/media/files/`.
   *
   * @param filename - Nome do arquivo.
   * @param fileBase64 - Conteúdo binário em Base64.
   * @param folder - Subpasta opcional em `files/`.
   * @returns Apresentação processada e salva.
   */
  async ingestFile(
    filename: string,
    fileBase64: string,
    folder?: string,
  ): Promise<PptxPresentation> {
    return httpClient.post(
      '/api/pptx/ingest',
      { filename, fileBase64, folder },
      { schema: PptxPresentationSchema },
    )
  },

  /**
   * Salva uma apresentação já pré-processada (ex: PDF renderizado via pdfjs-dist) e seu binário original.
   *
   * @param presentation - Objeto completo da apresentação.
   * @param fileBase64 - Binário original opcional em Base64 para gravação em `files/`.
   * @returns Apresentação salva.
   */
  async ingestPresentation(
    presentation: PptxPresentation,
    fileBase64?: string,
  ): Promise<PptxPresentation> {
    return httpClient.post(
      '/api/pptx/ingest',
      { presentation, fileBase64, folder: presentation.folder },
      { schema: PptxPresentationSchema },
    )
  },

  /**
   * Renomeia uma apresentação pelo ID.
   *
   * @param id - ID da apresentação.
   * @param newTitle - Novo título.
   * @returns Apresentação atualizada.
   */
  async renamePresentation(id: string, newTitle: string): Promise<PptxPresentation> {
    return httpClient.post(
      '/api/pptx/rename',
      { id, newTitle },
      { schema: PptxPresentationSchema },
    )
  },

  /**
   * Remove uma apresentação do repositório.
   *
   * @param id - ID da apresentação.
   * @returns Lista atualizada.
   */
  async deletePresentation(id: string): Promise<PptxPresentation[]> {
    return httpClient.delete(`/api/pptx/${encodeURIComponent(id)}`, {
      schema: z.array(PptxPresentationSchema),
    })
  },

  /**
   * Remove múltiplas apresentações em lote.
   *
   * @param ids - Lista de IDs a remover.
   * @returns Lista restante de apresentações.
   */
  async deleteBatch(ids: string[]): Promise<PptxPresentation[]> {
    return httpClient.post(
      '/api/pptx/delete-batch',
      { ids },
      { schema: z.array(PptxPresentationSchema) },
    )
  },

  /**
   * Move múltiplas apresentações para outra pasta em `files/`.
   *
   * @param ids - Lista de IDs selecionados.
   * @param targetFolder - Pasta de destino (`''` para raiz).
   * @returns Lista atualizada de apresentações.
   */
  async moveItems(ids: string[], targetFolder: string): Promise<PptxPresentation[]> {
    return httpClient.post(
      '/api/pptx/move',
      { ids, targetFolder },
      { schema: z.array(PptxPresentationSchema) },
    )
  },

  /**
   * Lista as subpastas existentes em `assets/media/files/`.
   *
   * @param signal - Sinal de cancelamento opcional.
   * @returns Lista ordenada de caminhos de pasta.
   */
  async listFolders(signal?: AbortSignal): Promise<string[]> {
    return httpClient.get('/api/pptx/folders', {
      signal,
      schema: z.array(z.string()),
    })
  },

  /**
   * Cria uma nova subpasta em `assets/media/files/`.
   *
   * @param path - Caminho relativo da pasta.
   * @returns Caminho criado.
   */
  async createFolder(path: string): Promise<{ path: string }> {
    return httpClient.post('/api/pptx/folders', { path })
  },

  /**
   * Renomeia uma subpasta em `assets/media/files/`.
   *
   * @param folderPath - Caminho atual.
   * @param newName - Novo nome da pasta.
   * @returns Novo caminho relativo.
   */
  async renameFolder(folderPath: string, newName: string): Promise<{ path: string }> {
    return httpClient.post('/api/pptx/rename', { folderPath, newName })
  },

  /**
   * Exclui uma subpasta de `assets/media/files/`.
   *
   * @param path - Caminho relativo da pasta.
   * @returns Resultado da exclusão.
   */
  async deleteFolder(path: string): Promise<{ path: string }> {
    return httpClient.delete('/api/pptx/folders', { searchParams: { path } })
  },

  /**
   * Reescaneia apresentações e pastas do repositório.
   *
   * @returns Decks e pastas atualizados.
   */
  async rescan(): Promise<{ decks: PptxPresentation[]; folders: string[] }> {
    return httpClient.post('/api/pptx/rescan', {})
  },

  /**
   * Abre a pasta local em `assets/media/files/` no explorador do SO.
   *
   * @param folder - Subpasta relativa opcional.
   * @returns Caminho aberto.
   */
  async openLocalFolder(folder?: string): Promise<{ path: string }> {
    return httpClient.post('/api/pptx/open-folder', { folder: folder || undefined })
  },

  /**
   * Revela e seleciona o arquivo da apresentação no explorador do SO.
   *
   * @param id - ID da apresentação.
   * @returns Caminho revelado.
   */
  async revealFile(id: string): Promise<{ path: string }> {
    return httpClient.post('/api/pptx/reveal-file', { id })
  },
}
