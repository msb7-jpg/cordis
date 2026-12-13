/**
 * @module ui/remote/RemoteTokenGate
 * @description Portão visual de validação de token RBAC para as rotas de controle remoto móvel.
 */

import type { ReactNode } from 'react';
import { Lock, Loader2 } from 'lucide-react';
import type { ActionCommand } from '@lumen/core';
import type { RemoteRole } from '@slices/remote/contracts/remote-contracts';
import { useRemoteTokenGate } from './hooks/useRemoteTokenGate';

/**
 * Propriedades do portão de autenticação para views remotas.
 */
interface RemoteTokenGateProps {
  requiredRole: RemoteRole;
  children: (dispatchAuthenticated: (cmd: ActionCommand) => void) => ReactNode;
}

/**
 * Bloqueia ou libera acesso às rotas `/remote/*` mediante validação de token no daemon.
 *
 * @param props - Papel exigido e render-prop autenticada.
 * @returns Elemento JSX do portão de autenticação ou o conteúdo filho autorizado.
 */
export function RemoteTokenGate(props: RemoteTokenGateProps) {
  const { requiredRole, children } = props;
  const { status, errorReason, draftToken, setDraftToken, submitToken, dispatchAuthenticated } =
    useRemoteTokenGate(requiredRole);

  if (status === 'checking') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-300">
        <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (status === 'denied') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-6 text-zinc-100">
        <div className="w-full max-w-sm rounded-xl border border-zinc-800 bg-zinc-950 p-6 text-center shadow-2xl">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/15 text-rose-400">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-base font-semibold text-white">Acesso Restrito</h1>
          <p className="mt-1.5 text-xs text-zinc-400">{errorReason}</p>
          <form
            onSubmit={event => {
              event.preventDefault();
              submitToken();
            }}
            className="mt-4 flex flex-col gap-2"
          >
            <input
              type="text"
              value={draftToken}
              onChange={event => setDraftToken(event.target.value)}
              placeholder="Digite o token de acesso..."
              className="rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-zinc-600"
            />
            <button
              type="submit"
              className="rounded-md bg-sky-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-sky-400 transition"
            >
              Validar Token
            </button>
          </form>
        </div>
      </div>
    );
  }

  return <>{children(dispatchAuthenticated)}</>;
}
