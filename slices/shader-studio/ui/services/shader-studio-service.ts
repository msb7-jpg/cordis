/**
 * @module slices/shader-studio/ui/services/shader-studio-service
 * @description Serviço HTTP (Ky) para salvar fundos animados `.webm` gerados no Estúdio.
 */

import { rawKy } from '@ui/core/network/http-client';

interface SaveWebmResponse {
  ok: boolean;
  data?: { id?: string; name?: string; scope?: string };
  error?: string;
}

interface SaveWebmRequest {
  filename: string;
  scope: 'WORSHIP_BG' | 'BIBLE_BG';
  videoBase64: string;
}

/**
 * Envia o `.webm` codificado em Base64 para persistência na pasta de fundos selecionada.
 *
 * @param payload - Dados do vídeo (`filename`, `scope` e `videoBase64`).
 * @returns Resposta JSON da API do daemon.
 */
export async function saveGeneratedWebmBackground(payload: SaveWebmRequest): Promise<SaveWebmResponse> {
  return rawKy
    .post('api/shader-studio/save-webm', {
      json: payload,
      timeout: 60_000,
    })
    .json<SaveWebmResponse>();
}
