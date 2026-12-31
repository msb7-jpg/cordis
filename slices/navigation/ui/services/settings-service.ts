/**
 * @module slices/navigation/ui/services/settings-service
 * @description Cliente HTTP tipado para leitura e persistência estruturada de `settings.json`.
 */

import { httpClient } from '@ui/core/network/http-client';
import {
  CordisSettingsSchema,
  type CordisSettings,
  type CordisSettingsPatch,
} from '../../contracts/settings-contracts';

const SETTINGS_ENDPOINT = '/api/settings' as const;

/**
 * Serviço de comunicação REST com `/api/settings`.
 */
export const settingsService = {
  /**
   * Obtém o conteúdo validado de `settings.json` no daemon.
   *
   * @param signal - AbortSignal opcional para cancelamento.
   * @returns Configurações globais atuais.
   */
  async getSettings(signal?: AbortSignal): Promise<CordisSettings> {
    return httpClient.get(SETTINGS_ENDPOINT, { signal, schema: CordisSettingsSchema });
  },

  /**
   * Aplica atualização parcial validada em `settings.json` (preservando comentários).
   *
   * @param patch - Campos globais a atualizar.
   * @returns Configurações globais após persistência.
   */
  async updateSettings(patch: CordisSettingsPatch): Promise<CordisSettings> {
    return httpClient.post(SETTINGS_ENDPOINT, patch, { schema: CordisSettingsSchema });
  },
};
