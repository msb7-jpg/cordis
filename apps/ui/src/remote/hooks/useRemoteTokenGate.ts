/**
 * @module ui/remote/hooks/useRemoteTokenGate
 * @description Hook de validação de token RBAC para acesso às interfaces remotas (`/remote/*`).
 */

import { useCallback, useEffect, useRef } from 'react';
import { useSignal } from '@preact/signals-react';
import type { ActionCommand } from '@cordis/core';
import { remoteService } from '@slices/remote/ui/services/remote-service';
import type { RemoteRole } from '@slices/remote/contracts/remote-contracts';
import { setRemoteOperatorToken } from '@ui/core/network/http-client';

/** Status de verificação do token de acesso remoto. */
type RemoteGateStatus = 'initial-checking' | 'checking' | 'authorized' | 'denied';

const VERIFY_TIMEOUT_MS = 4000;

function evaluateVerifyResult(
  result: { valid: boolean; role: RemoteRole | null; reason?: string },
  requiredRole: RemoteRole,
): string | null {
  if (!result.valid) {
    return result.reason || 'Código inválido ou controle remoto desativado.';
  }
  if (requiredRole === 'operator' && result.role !== 'operator') {
    return 'Este código é restrito ao modo Pregador.';
  }
  return null;
}

/**
 * Gerencia leitura, validação junto ao daemon (com timeout e cancelamento) e despacho autenticado.
 *
 * @param requiredRole - Papel mínimo exigido pela rota (`preacher` ou `operator`).
 * @returns Estado do portão de autenticação e manipuladores de submissão/despacho.
 */
export function useRemoteTokenGate(requiredRole: RemoteRole) {
  const initialToken = new URLSearchParams(window.location.search).get('token') || '';
  const activeToken = useSignal<string>(initialToken.trim());
  const draftToken = useSignal('');
  const status = useSignal<RemoteGateStatus>(initialToken.trim() ? 'initial-checking' : 'denied');
  const errorReason = useSignal<string>(
    initialToken.trim() ? '' : 'Token de acesso ausente. Escaneie o QR Code na cabine.',
  );
  const abortRef = useRef<AbortController | null>(null);
  const hasAutoVerifiedRef = useRef(false);

  const verifyCandidate = useCallback(
    async (candidate: string, isInitial: boolean) => {
      const cleaned = candidate.trim();
      if (!cleaned) {
        status.value = 'denied';
        errorReason.value = 'Digite um código de acesso válido.';
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      status.value = isInitial ? 'initial-checking' : 'checking';
      errorReason.value = '';

      try {
        const res = await remoteService.verifyToken(cleaned, {
          signal: controller.signal,
          timeout: VERIFY_TIMEOUT_MS,
        });
        if (controller.signal.aborted) return;

        const rejectionReason = evaluateVerifyResult(res, requiredRole);
        if (rejectionReason) {
          setRemoteOperatorToken(null);
          status.value = 'denied';
          errorReason.value = rejectionReason;
          return;
        }
        setRemoteOperatorToken(res.role === 'operator' ? cleaned : null);
        activeToken.value = cleaned;
        status.value = 'authorized';
      } catch {
        if (!controller.signal.aborted) {
          status.value = 'denied';
          errorReason.value = 'Sem resposta do servidor. Verifique o Wi-Fi e o endereço.';
        }
      }
    },
    [activeToken, errorReason, requiredRole, status],
  );

  useEffect(() => {
    if (!hasAutoVerifiedRef.current && initialToken.trim()) {
      hasAutoVerifiedRef.current = true;
      void verifyCandidate(initialToken, true);
    }
    return () => {
      abortRef.current?.abort();
    };
  }, [initialToken, verifyCandidate]);

  const submitToken = useCallback(() => {
    void verifyCandidate(draftToken.value, false);
  }, [draftToken, verifyCandidate]);

  const dispatchAuthenticated = useCallback(
    (command: ActionCommand) => {
      void remoteService.dispatchRemoteCommand(activeToken.value, command).catch(() => {
        // Comando rejeitado pelo servidor
      });
    },
    [activeToken],
  );

  return {
    status: status.value,
    errorReason: errorReason.value,
    draftToken: draftToken.value,
    setDraftToken: (value: string) => {
      draftToken.value = value;
      if (errorReason.value) errorReason.value = '';
    },
    submitToken,
    dispatchAuthenticated,
  };
}
