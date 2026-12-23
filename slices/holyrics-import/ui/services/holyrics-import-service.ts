/**
 * @module slices/holyrics-import/ui/services/holyrics-import-service
 * @description Cliente HTTP tipado (Ky + Zod v4) para análise e importação de configurações/dados do Holyrics.
 */

import { ApiError, httpClient, rawKy } from '@ui/core/network/http-client';
import {
  HolyricsApplyResultSchema,
  HolyricsDetectResponseSchema,
  HolyricsScanResultSchema,
  type HolyricsApplyRequest,
  type HolyricsApplyResult,
  type HolyricsDetectResponse,
  type HolyricsScanResult,
} from '../../contracts/holyrics-import-contracts';

export const holyricsImportService = {
  /**
   * Detecta automaticamente instalações locais do Holyrics no host.
   *
   * @param signal - Sinal de cancelamento opcional.
   * @returns Lista de instalações válidas encontradas.
   */
  async detectInstalls(signal?: AbortSignal): Promise<HolyricsDetectResponse> {
    return httpClient.get('/api/holyrics-import/detect', {
      signal,
      schema: HolyricsDetectResponseSchema,
    });
  },
  /**
   * Envia arquivos `.hbac`, `.zip` ou arquivos avulsos do Holyrics para análise sem alterar dados locais.
   *
   * @param files - Lista de arquivos selecionados pelo usuário.
   * @returns Resultado da análise com itens importáveis, parciais e não suportados.
   */
  async scanUploadedFiles(files: File[]): Promise<HolyricsScanResult> {
    const formData = new FormData();
    for (const file of files) {
      formData.append('files', file);
    }
    const response = await rawKy.post('api/holyrics-import/scan', {
      body: formData,
      timeout: 120_000,
      throwHttpErrors: false,
    });
    const envelope = (await response.json()) as { ok: boolean; data?: unknown; error?: string };
    if (!response.ok || !envelope.ok) {
      throw new ApiError(envelope.error ?? `Erro HTTP ${response.status}`, response.status, envelope);
    }
    const parsed = HolyricsScanResultSchema.safeParse(envelope.data);
    if (!parsed.success) {
      throw new ApiError(`Falha na validação da resposta: ${parsed.error.message}`, response.status, envelope.data);
    }
    return parsed.data;
  },

  /**
   * Analisa uma pasta local `Holyrics/files/` diretamente no daemon.
   *
   * @param folderPath - Caminho absoluto da pasta no sistema de arquivos local.
   * @returns Resultado da análise com itens importáveis, parciais e não suportados.
   */
  async scanFolder(folderPath: string): Promise<HolyricsScanResult> {
    return httpClient.post(
      '/api/holyrics-import/scan',
      { folderPath },
      {
        schema: HolyricsScanResultSchema,
        timeout: 120_000,
      },
    );
  },

  /**
   * Aplica seletivamente os itens aprovados de um `scanId` prévio.
   *
   * @param payload - Identificador da análise, IDs selecionados e opção de sobrescrita.
   * @returns Relatório detalhado dos registros importados, ignorados e erros.
   */
  async applyImport(payload: HolyricsApplyRequest): Promise<HolyricsApplyResult> {
    return httpClient.post('/api/holyrics-import/apply', payload, {
      schema: HolyricsApplyResultSchema,
      timeout: 180_000,
    });
  },

  /**
   * Descarta uma sessão de staging no daemon ao fechar/cancelar o assistente.
   *
   * @param scanId - Identificador da sessão de staging.
   */
  async discardScan(scanId: string): Promise<void> {
    await httpClient.delete(`/api/holyrics-import/scan/${encodeURIComponent(scanId)}`);
  },
};
