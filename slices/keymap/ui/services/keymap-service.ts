/**
 * @module slices/keymap/ui/services/keymap-service
 * @description Serviço HTTP tipado (Ky) para leitura, edição JSONC e restauração de atalhos de teclado.
 */

import { z } from 'zod';
import { httpClient } from '@ui/core/network/http-client';
import type { KeymapConfig } from '../../contracts/keymap-contracts';

const RawContentSchema = z.object({ content: z.string() });
const JsonSchemaPayloadSchema = z.record(z.string(), z.unknown());

export const keymapService = {
  /**
   * Obtém a configuração ativa de atalhos persistida em `keybindings.json`.
   *
   * @param signal - Sinal de cancelamento opcional.
   * @returns Configuração de atalhos do servidor.
   */
  async getKeymap(signal?: AbortSignal): Promise<KeymapConfig> {
    return httpClient.get<KeymapConfig>('/api/keymap', { signal });
  },

  /**
   * Obtém o texto JSONC bruto de `keybindings.json` preservando comentários.
   *
   * @param signal - Sinal de cancelamento opcional.
   * @returns Conteúdo textual JSONC.
   */
  async getRawKeymap(signal?: AbortSignal): Promise<string> {
    const res = await httpClient.get('/api/keymap/raw', { signal, schema: RawContentSchema });
    return res.content;
  },

  /**
   * Valida e persiste o texto JSONC bruto de `keybindings.json`.
   *
   * @param content - Conteúdo JSONC editado.
   * @returns Conteúdo salvo no daemon.
   */
  async saveRawKeymap(content: string): Promise<{ content: string }> {
    return httpClient.post('/api/keymap/raw', { content }, { schema: RawContentSchema });
  },

  /**
   * Obtém o JSON Schema de `keybindings.json` para validação e autocomplete no Monaco.
   *
   * @param signal - Sinal de cancelamento opcional.
   * @returns Definição JSON Schema Draft 2020-12.
   */
  async getKeymapSchema(signal?: AbortSignal): Promise<Record<string, unknown>> {
    return httpClient.get('/api/keymap/schema', { signal, schema: JsonSchemaPayloadSchema });
  },

  /**
   * Restaura todos os atalhos de teclado para o padrão de fábrica.
   *
   * @returns Configuração restaurada do servidor.
   */
  async resetKeymap(): Promise<KeymapConfig> {
    return httpClient.post<KeymapConfig>('/api/keymap/reset', {});
  },
};
