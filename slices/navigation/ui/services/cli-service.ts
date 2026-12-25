/**
 * @module slices/navigation/ui/services/cli-service
 * @description Cliente HTTP tipado para consulta e atualização da configuração opt-in da CLI (`/api/cli/config`).
 */

import { httpClient } from '@ui/core/network/http-client';
import { CliAccessStatusSchema, type CliAccessStatus, type CliConfig } from '../../contracts/cli-contracts';

const CLI_CONFIG_ENDPOINT = '/api/cli/config' as const;

export const cliService = {
  /**
   * Consulta a configuração atual da CLI e a contagem em tempo real de clientes WebSocket conectados.
   *
   * @param signal - Sinal de cancelamento opcional da requisição.
   * @returns Snapshot validado `CliAccessStatus`.
   */
  async getAccessStatus(signal?: AbortSignal): Promise<CliAccessStatus> {
    return httpClient.get(CLI_CONFIG_ENDPOINT, {
      signal,
      schema: CliAccessStatusSchema,
    });
  },

  /**
   * Atualiza parcialmente a configuração da CLI (`enabled` e/ou `autoStart`) no daemon.
   *
   * @param config - Campos parciais a atualizar.
   * @returns Snapshot atualizado validado `CliAccessStatus`.
   */
  async updateConfig(config: Partial<CliConfig>): Promise<CliAccessStatus> {
    return httpClient.post(CLI_CONFIG_ENDPOINT, config, {
      schema: CliAccessStatusSchema,
    });
  },
};
