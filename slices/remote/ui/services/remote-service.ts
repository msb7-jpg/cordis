/**
 * @module slices/remote/ui/services/remote-service
 * @description Serviço cliente HTTP para pareamento via QR Code e despacho autenticado de comandos móveis.
 */

import { ApiError, httpClient } from '@ui/core/network/http-client';
import type { ActionCommand, ScreenState } from '@cordis/core';
import type { RemotePairingInfo, RemoteRole, RemoteServerConfig } from '../../contracts/remote-contracts';
import { RemotePairingInfoSchema } from '../../contracts/remote-contracts';

function mapVerifyTokenError(error: unknown): {
  valid: boolean;
  role: RemoteRole | null;
  enabled: boolean;
  reason: string;
} {
  if (error instanceof ApiError && error.statusCode === 403) {
    const body = error.originalData as { error?: string; data?: { enabled?: boolean; reason?: string } } | null;
    return {
      valid: false,
      role: null,
      enabled: body?.data?.enabled ?? true,
      reason: body?.data?.reason || body?.error || 'Código de acesso inválido ou expirado.',
    };
  }
  return {
    valid: false,
    role: null,
    enabled: true,
    reason: 'Sem resposta do servidor. Verifique o Wi-Fi e o endereço.',
  };
}

export const remoteService = {
  /**
   * Obtém os endereços LAN e tokens atuais para renderizar os QR Codes de pareamento.
   *
   * @param signal - Sinal de cancelamento opcional.
   * @returns Dados validados `RemotePairingInfo`.
   */
  async getPairingInfo(signal?: AbortSignal): Promise<RemotePairingInfo> {
    return httpClient.get('/api/remote/info', {
      signal,
      schema: RemotePairingInfoSchema,
    });
  },

  /**
   * Rotaciona os tokens de pareamento móvel por segurança.
   *
   * @returns Novas URLs e tokens gerados.
   */
  async rotateTokens(): Promise<RemotePairingInfo> {
    return httpClient.post('/api/remote/rotate', {}, { schema: RemotePairingInfoSchema });
  },

  async verifyToken(
    token: string,
    options?: { signal?: AbortSignal; timeout?: number },
  ): Promise<{ valid: boolean; role: RemoteRole | null; enabled: boolean; reason?: string }> {
    try {
      return await httpClient.get<{ valid: boolean; role: RemoteRole | null; enabled: boolean; reason?: string }>(
        '/api/remote/verify',
        { searchParams: { token }, signal: options?.signal, timeout: options?.timeout ?? 4000 },
      );
    } catch (error) {
      return mapVerifyTokenError(error);
    }
  },

  async updateConfig(partial: Partial<RemoteServerConfig>): Promise<RemotePairingInfo> {
    return httpClient.post('/api/remote/config', partial, { schema: RemotePairingInfoSchema });
  },

  /**
   * Despacha um comando validado pelo token RBAC do dispositivo móvel.
   *
   * @param token - Token de autorização (`preacher` ou `operator`).
   * @param command - Comando da FSM a executar.
   * @returns Novo estado da projeção.
   */
  async dispatchRemoteCommand(token: string, command: ActionCommand): Promise<ScreenState> {
    return httpClient.post('/api/remote/dispatch', { token, command });
  },
};
