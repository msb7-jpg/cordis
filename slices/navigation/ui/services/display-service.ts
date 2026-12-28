/**
 * @module slices/navigation/ui/services/display-service
 * @description Serviço HTTP tipado (Ky + Zod v4) para configurações de projetor, calibração física e Tema Global.
 */

import { z } from 'zod';
import { httpClient } from '@ui/core/network/http-client';
import { BroadcastSettingsSchema, type BroadcastSettings } from '../../contracts/broadcast-contracts';
import {
  GlobalThemeConfigSchema,
  ProjectorDisplayConfigSchema,
  type GlobalThemeConfig,
  type ProjectorDisplayConfig,
} from '../../contracts/projector-contracts';

const SystemFontsPayloadSchema = z.object({
  fonts: z.array(z.string()),
});

export const displayService = {
  /**
   * Obtém a configuração persistida do projetor e calibração de saída.
   *
   * @param signal - Sinal de cancelamento opcional.
   * @returns Configuração validada do projetor.
   */
  async getProjectorConfig(signal?: AbortSignal): Promise<ProjectorDisplayConfig> {
    return httpClient.get('/api/navigation/projector-settings', {
      signal,
      schema: ProjectorDisplayConfigSchema,
    });
  },

  /**
   * Salva a configuração do projetor e transmite via WebSocket para o `/projector`.
   *
   * @param config - Configuração atualizada do projetor.
   * @returns Configuração validada e salva.
   */
  async saveProjectorConfig(config: ProjectorDisplayConfig): Promise<ProjectorDisplayConfig> {
    return httpClient.post('/api/navigation/projector-settings', config, {
      schema: ProjectorDisplayConfigSchema,
    });
  },

  /**
   * Obtém o Tema Global da projeção.
   *
   * @param signal - Sinal de cancelamento opcional.
   * @returns Tema Global validado.
   */
  async getGlobalTheme(signal?: AbortSignal): Promise<GlobalThemeConfig> {
    return httpClient.get('/api/navigation/theme-settings', {
      signal,
      schema: GlobalThemeConfigSchema,
    });
  },

  /**
   * Salva o Tema Global da projeção e sincroniza em tempo real.
   *
   * @param theme - Tema Global atualizado.
   * @returns Tema Global validado e salvo.
   */
  async saveGlobalTheme(theme: GlobalThemeConfig): Promise<GlobalThemeConfig> {
    return httpClient.post('/api/navigation/theme-settings', theme, {
      schema: GlobalThemeConfigSchema,
    });
  },

  /**
   * Obtém as configurações independentes de estilo das Legendas ao Vivo (broadcast).
   *
   * @param signal - Sinal de cancelamento opcional.
   * @returns Configurações validadas de broadcast.
   */
  async getBroadcastSettings(signal?: AbortSignal): Promise<BroadcastSettings> {
    return httpClient.get('/api/navigation/broadcast-settings', {
      signal,
      schema: BroadcastSettingsSchema,
    });
  },

  /**
   * Salva as configurações de estilo das Legendas ao Vivo e sincroniza via WebSocket.
   *
   * @param settings - Configurações atualizadas de broadcast.
   * @returns Configurações validadas e salvas.
   */
  async saveBroadcastSettings(settings: BroadcastSettings): Promise<BroadcastSettings> {
    return httpClient.post('/api/navigation/broadcast-settings', settings, {
      schema: BroadcastSettingsSchema,
    });
  },

  /**
   * Lista as famílias tipográficas instaladas no sistema operacional via daemon.
   *
   * @param signal - Sinal de cancelamento opcional.
   * @returns Nomes de famílias tipográficas instaladas no SO.
   */
  async getSystemFonts(signal?: AbortSignal): Promise<string[]> {
    const payload = await httpClient.get('/api/navigation/fonts', {
      signal,
      schema: SystemFontsPayloadSchema,
    });
    return payload.fonts;
  },
};
