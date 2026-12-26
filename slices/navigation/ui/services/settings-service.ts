/**
 * @module slices/navigation/ui/services/settings-service
 * @description Cliente HTTP tipado para leitura e persistência do arquivo global `settings.json`.
 */

import { z } from 'zod';
import { httpClient } from '@ui/core/network/http-client';
import {
  CordisSettingsSchema,
  type CordisSettings,
  type CordisSettingsPatch,
} from '../../contracts/settings-contracts';

const SETTINGS_ENDPOINT = '/api/settings' as const;
const SETTINGS_SCHEMA_ENDPOINT = '/api/settings/schema' as const;
const JsonSchemaPayloadSchema = z.record(z.string(), z.unknown());

/**
 * Serviço de comunicação REST com `/api/settings` e `/api/settings/schema`.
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
   * Obtém o JSON Schema gerado dinamicamente pelo daemon para validação e autocomplete no editor.
   *
   * @param signal - AbortSignal opcional para cancelamento.
   * @returns Definição JSON Schema Draft 2020-12.
   */
  async getSettingsSchema(signal?: AbortSignal): Promise<Record<string, unknown>> {
    return httpClient.get(SETTINGS_SCHEMA_ENDPOINT, { signal, schema: JsonSchemaPayloadSchema });
  },

  /**
   * Aplica atualização parcial validada em `settings.json`.
   *
   * @param patch - Campos globais a atualizar.
   * @returns Configurações globais após persistência.
   */
  async updateSettings(patch: CordisSettingsPatch): Promise<CordisSettings> {
    return httpClient.post(SETTINGS_ENDPOINT, patch, { schema: CordisSettingsSchema });
  },
};
