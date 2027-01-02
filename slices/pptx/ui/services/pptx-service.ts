/**
 * @module slices/pptx/ui/services/pptx-service
 * @description Serviço cliente HTTP para listagem, ingestão, renderização fiel, pastas isoladas em `files/` e ações no SO (RF-21).
 */

import { z } from 'zod';
import { httpClient } from '@ui/core/network/http-client';
import {
  PptxPresentationSchema,
  PptxRenderCapabilitiesSchema,
  type PptxPresentation,
  type PptxRenderCapabilities,
  type PptxRenderProgress,
} from '../../contracts/pptx-contracts';

const RENDER_REQUEST_TIMEOUT_MS = 60_000;

/**
 * Converte um arquivo Blob/File do navegador para string Base64 sem estourar a pilha de argumentos.
 *
 * @param file - Arquivo selecionado pelo usuário.
 * @returns Conteúdo binário codificado em Base64.
 */
export async function encodeFileToBase64(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  let binaryStr = '';
  for (let index = 0; index < bytes.length; index++) {
    const byte = bytes[index];
    if (byte !== undefined) {
      binaryStr += String.fromCharCode(byte);
    }
  }
  return btoa(binaryStr);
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
    });
  },

  /**
   * Consulta os motores locais de renderização PPTX detectados no daemon.
   *
   * @param signal - Sinal de cancelamento opcional.
   * @returns Capacidades detectadas (`powerpoint_com`, `libreoffice_pdf`, `text_fallback`).
   */
  async getCapabilities(signal?: AbortSignal): Promise<PptxRenderCapabilities> {
    return httpClient.get('/api/pptx/capabilities', {
      signal,
      schema: PptxRenderCapabilitiesSchema,
    });
  },

  /**
   * Ingere um arquivo `.pptx` ou `.pdf` gravando cópia em `assets/media/files/` e renderizando slides no daemon.
   *
   * @param filename - Nome do arquivo.
   * @param fileBase64 - Conteúdo binário em Base64.
   * @param folder - Subpasta opcional em `files/`.
   * @returns Apresentação processada e salva.
   */
  async ingestFile(filename: string, fileBase64: string, folder?: string): Promise<PptxPresentation> {
    return httpClient.post(
      '/api/pptx/ingest',
      { filename, fileBase64, folder },
      { schema: PptxPresentationSchema, timeout: RENDER_REQUEST_TIMEOUT_MS },
    );
  },

  /**
   * Salva uma apresentação já pré-processada (ex: PDF renderizado via pdfjs-dist) e seu binário original.
   *
   * @param presentation - Objeto completo da apresentação.
   * @param fileBase64 - Binário original opcional em Base64 para gravação em `files/`.
   * @returns Apresentação salva.
   */
  async ingestPresentation(presentation: PptxPresentation, fileBase64?: string): Promise<PptxPresentation> {
    return httpClient.post(
      '/api/pptx/ingest',
      { presentation, fileBase64, folder: presentation.folder },
      { schema: PptxPresentationSchema, timeout: RENDER_REQUEST_TIMEOUT_MS },
    );
  },

  /**
   * Solicita ao daemon nova rasterização em disco para uma apresentação PPTX existente.
   *
   * @param id - Identificador da apresentação.
   * @returns Apresentação atualizada após renderização.
   */
  async rerenderPresentation(id: string): Promise<PptxPresentation> {
    return httpClient.post(
      '/api/pptx/rerender',
      { id },
      { schema: PptxPresentationSchema, timeout: RENDER_REQUEST_TIMEOUT_MS },
    );
  },

  /**
   * Renomeia uma apresentação pelo ID.
   *
   * @param id - ID da apresentação.
   * @param newTitle - Novo título.
   * @returns Apresentação atualizada.
   */
  async renamePresentation(id: string, newTitle: string): Promise<PptxPresentation> {
    return httpClient.post('/api/pptx/rename', { id, newTitle }, { schema: PptxPresentationSchema });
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
    });
  },

  /**
   * Remove múltiplas apresentações em lote.
   *
   * @param ids - Lista de IDs a remover.
   * @returns Lista restante de apresentações.
   */
  async deleteBatch(ids: string[]): Promise<PptxPresentation[]> {
    return httpClient.post('/api/pptx/delete-batch', { ids }, { schema: z.array(PptxPresentationSchema) });
  },

  /**
   * Move múltiplas apresentações para outra pasta em `files/`.
   *
   * @param ids - Lista de IDs selecionados.
   * @param targetFolder - Pasta de destino (`''` para raiz).
   * @returns Lista atualizada de apresentações.
   */
  async moveItems(ids: string[], targetFolder: string): Promise<PptxPresentation[]> {
    return httpClient.post('/api/pptx/move', { ids, targetFolder }, { schema: z.array(PptxPresentationSchema) });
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
    });
  },

  /**
   * Cria uma nova subpasta em `assets/media/files/`.
   *
   * @param path - Caminho relativo da pasta.
   * @returns Caminho criado.
   */
  async createFolder(path: string): Promise<{ path: string }> {
    return httpClient.post('/api/pptx/folders', { path });
  },

  /**
   * Renomeia uma subpasta em `assets/media/files/`.
   *
   * @param folderPath - Caminho atual.
   * @param newName - Novo nome da pasta.
   * @returns Novo caminho relativo.
   */
  async renameFolder(folderPath: string, newName: string): Promise<{ path: string }> {
    return httpClient.post('/api/pptx/rename', { folderPath, newName });
  },

  /**
   * Exclui uma subpasta de `assets/media/files/`.
   *
   * @param path - Caminho relativo da pasta.
   * @returns Resultado da exclusão.
   */
  async deleteFolder(path: string): Promise<{ path: string }> {
    return httpClient.delete('/api/pptx/folders', { searchParams: { path } });
  },

  /**
   * Reescaneia apresentações e pastas do repositório.
   *
   * @returns Decks e pastas atualizados.
   */
  async rescan(): Promise<{
    decks: PptxPresentation[];
    folders: string[];
    queuedIds?: string[];
    total?: number;
    progress?: PptxRenderProgress;
  }> {
    return httpClient.post('/api/pptx/rescan', {});
  },

  /**
   * Dispara re-renderização em lote não-bloqueante no daemon (`pending` ou `all`).
   *
   * @param mode - `'pending'` para pendentes ou `'all'` para todo o acervo.
   * @returns IDs enfileirados e total.
   */
  async rerenderBatch(mode: 'pending' | 'all'): Promise<{ queuedIds: string[]; total: number }> {
    return httpClient.post('/api/pptx/rerender-batch', { mode });
  },

  /**
   * Abre a pasta local em `assets/media/files/` no explorador do SO.
   *
   * @param folder - Subpasta relativa opcional.
   * @returns Caminho aberto.
   */
  async openLocalFolder(folder?: string): Promise<{ path: string }> {
    return httpClient.post('/api/pptx/open-folder', { folder: folder || undefined });
  },

  /**
   * Revela e seleciona o arquivo da apresentação no explorador do SO.
   *
   * @param id - ID da apresentação.
   * @returns Caminho revelado.
   */
  async revealFile(id: string): Promise<{ path: string }> {
    return httpClient.post('/api/pptx/reveal-file', { id });
  },
};
