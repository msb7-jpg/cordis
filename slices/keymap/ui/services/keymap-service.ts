/**
 * @module slices/keymap/ui/services/keymap-service
 * @description Serviço HTTP tipado (Ky) para leitura dos atalhos de teclado ativos.
 */

import { httpClient } from '@ui/core/network/http-client';
import type { KeymapConfig } from '../../contracts/keymap-contracts';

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
};
