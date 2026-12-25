/**
 * @module ui/remote/hooks/useRemoteTokenGate
 * @description Hook de validação de token RBAC para acesso às interfaces remotas (`/remote/*`).
 */

import { useCallback, useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import type { ActionCommand } from '@cordis/core';
import { remoteService } from '@slices/remote/ui/services/remote-service';
import type { RemoteRole } from '@slices/remote/contracts/remote-contracts';
import { setRemoteOperatorToken } from '@ui/core/network/http-client';

/**
 * Status de verificação do token de acesso remoto.
 */
type RemoteGateStatus = 'checking' | 'authorized' | 'denied';

/**
 * Gerencia leitura, validação junto ao daemon e despacho autenticado de comandos remotos.
 *
 * @param requiredRole - Papel mínimo exigido pela rota (`preacher` ou `operator`).
 * @returns Estado do portão de autenticação e manipuladores de submissão/despacho.
 */
export function useRemoteTokenGate(requiredRole: RemoteRole) {
  const initialToken = new URLSearchParams(window.location.search).get('token') || '';
  const token = useSignal<string>(initialToken);
  const draftToken = useSignal('');
  const status = useSignal<RemoteGateStatus>(initialToken.trim() ? 'checking' : 'denied');
  const errorReason = useSignal<string>(
    initialToken.trim() ? 'Token de acesso obrigatório.' : 'Token de acesso ausente. Escaneie o QR Code na cabine.',
  );

  const currentToken = token.value.trim();

  useEffect(() => {
    if (!currentToken) {
      return;
    }

    let cancelled = false;
    remoteService
      .verifyToken(currentToken)
      .then(res => {
        if (cancelled) return;
        if (!res.valid) {
          setRemoteOperatorToken(null);
          status.value = 'denied';
          errorReason.value = res.reason || 'Token inválido ou controle remoto desativado.';
          return;
        }
        if (requiredRole === 'operator' && res.role !== 'operator') {
          setRemoteOperatorToken(null);
          status.value = 'denied';
          errorReason.value = 'Este token é restrito ao modo Pregador.';
          return;
        }
        if (res.role === 'operator') {
          setRemoteOperatorToken(currentToken);
        } else {
          setRemoteOperatorToken(null);
        }
        status.value = 'authorized';
      })
      .catch(() => {
        if (!cancelled) {
          status.value = 'denied';
          errorReason.value = 'Não foi possível validar o token com o servidor.';
        }
      });

    return () => {
      cancelled = true;
    };
  }, [currentToken, requiredRole, status, errorReason]);

  const submitToken = useCallback(() => {
    const cleaned = draftToken.value.trim();
    if (!cleaned) return;
    status.value = 'checking';
    token.value = cleaned;
  }, [draftToken, status, token]);

  const dispatchAuthenticated = useCallback(
    (command: ActionCommand) => {
      void remoteService.dispatchRemoteCommand(currentToken, command).catch(() => {
        // Comando rejeitado pelo servidor
      });
    },
    [currentToken],
  );

  return {
    status: status.value,
    errorReason: errorReason.value,
    draftToken: draftToken.value,
    setDraftToken: (value: string) => {
      draftToken.value = value;
    },
    submitToken,
    dispatchAuthenticated,
  };
}
