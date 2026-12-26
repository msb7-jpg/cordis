/**
 * @module slices/navigation/ui/services/settings-service
 * @description Cliente HTTP tipado para leitura e persistência de `settings.json` (JSONC) e seu JSON Schema.
 */

import { z } from 'zod';
import { httpClient } from '@ui/core/network/http-client';
import {
  CordisSettingsSchema,
  type CordisSettings,
  type CordisSettingsPatch,
} from '../../contracts/settings-contracts';

const SETTINGS_ENDPOINT = '/api/settings' as const;
const SETTINGS_RAW_ENDPOINT = '/api/settings/raw' as const;
const SETTINGS_SCHEMA_ENDPOINT = '/api/settings/schema' as const;
const JsonSchemaPayloadSchema = z.record(z.string(), z.unknown());
const RawContentSchema = z.object({ content: z.string() });
const SaveRawResponseSchema = z.object({ content: z.string(), settings: CordisSettingsSchema });

/**
 * Serviço de comunicação REST com `/api/settings/*`.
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
   * Obtém o texto JSONC bruto de `settings.json` preservando comentários do usuário.
   *
   * @param signal - AbortSignal opcional para cancelamento.
   * @returns Conteúdo textual JSONC.
   */
  async getRawSettings(signal?: AbortSignal): Promise<string> {
    const res = await httpClient.get(SETTINGS_RAW_ENDPOINT, { signal, schema: RawContentSchema });
    return res.content;
  },

  /**
   * Valida e salva o texto JSONC bruto de `settings.json`.
   *
   * @param content - Texto JSONC editado no Monaco.
   * @returns Conteúdo salvo e objeto `CordisSettings` validado.
   */
  async saveRawSettings(content: string): Promise<{ content: string; settings: CordisSettings }> {
    return httpClient.post(SETTINGS_RAW_ENDPOINT, { content }, { schema: SaveRawResponseSchema });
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
   * Aplica atualização parcial validada em `settings.json` (preservando comentários).
   *
   * @param patch - Campos globais a atualizar.
   * @returns Configurações globais após persistência.
   */
  async updateSettings(patch: CordisSettingsPatch): Promise<CordisSettings> {
    return httpClient.post(SETTINGS_ENDPOINT, patch, { schema: CordisSettingsSchema });
  },
};
