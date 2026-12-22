/**
 * @module slices/keymap/ui/services/keymap-service
 * @description Serviço HTTP tipado (Ky) para leitura e restauração de atalhos de teclado.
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

  /**
   * Restaura todos os atalhos de teclado para o padrão de fábrica.
   *
   * @returns Configuração restaurada do servidor.
   */
  async resetKeymap(): Promise<KeymapConfig> {
    return httpClient.post<KeymapConfig>('/api/keymap/reset', {});
  },
};
