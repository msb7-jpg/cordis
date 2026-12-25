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

interface TokenOutcome {
  authorized: boolean;
  role: RemoteRole | null;
  errorReason: string;
}

function evaluateVerifyResult(
  result: { valid: boolean; role: RemoteRole | null; reason?: string },
  requiredRole: RemoteRole,
): TokenOutcome {
  if (!result.valid) {
    return {
      authorized: false,
      role: null,
      errorReason: result.reason || 'Código inválido ou controle remoto desativado.',
    };
  }
  if (requiredRole === 'operator' && result.role !== 'operator') {
    return { authorized: false, role: null, errorReason: 'Este código é restrito ao modo Pregador.' };
  }
  return { authorized: true, role: result.role, errorReason: '' };
}

async function runTokenVerification(
  candidate: string,
  requiredRole: RemoteRole,
  signal: AbortSignal,
): Promise<TokenOutcome | null> {
  try {
    const res = await remoteService.verifyToken(candidate, { signal, timeout: VERIFY_TIMEOUT_MS });
    if (signal.aborted) return null;
    return evaluateVerifyResult(res, requiredRole);
  } catch {
    if (signal.aborted) return null;
    return {
      authorized: false,
      role: null,
      errorReason: 'Sem resposta do servidor. Verifique o Wi-Fi e o endereço.',
    };
  }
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
  const autoVerifyDoneRef = useRef(!initialToken.trim());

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

      const outcome = await runTokenVerification(cleaned, requiredRole, controller.signal);
      if (abortRef.current === controller) abortRef.current = null;
      if (!outcome) return;

      if (isInitial) autoVerifyDoneRef.current = true;
      setRemoteOperatorToken(outcome.authorized && outcome.role === 'operator' ? cleaned : null);
      if (outcome.authorized) {
        activeToken.value = cleaned;
        status.value = 'authorized';
      } else {
        status.value = 'denied';
        errorReason.value = outcome.errorReason;
      }
    },
    [activeToken, errorReason, requiredRole, status],
  );

  useEffect(() => {
    if (!autoVerifyDoneRef.current && initialToken.trim()) {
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
