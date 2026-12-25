/**
 * @module ui/remote/RemoteTokenGate
 * @description Portão visual de validação de token RBAC para as rotas de controle remoto móvel.
 */

import type { ReactNode } from 'react';
import { Lock, Loader2 } from '@ui/components/ui/icons';
import type { ActionCommand } from '@cordis/core';
import type { RemoteRole } from '@slices/remote/contracts/remote-contracts';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { Input } from '@ui/components/ui/input';
import { Surface } from '@ui/components/ui/surface';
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
 * @returns Elemento JSX do portão de autenticação ou conteúdo filho autorizado.
 */
export function RemoteTokenGate(props: RemoteTokenGateProps) {
  const { requiredRole, children } = props;
  const { status, errorReason, draftToken, setDraftToken, submitToken, dispatchAuthenticated } =
    useRemoteTokenGate(requiredRole);

  if (status === 'initial-checking') {
    return (
      <Surface tone="canvas" className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </Surface>
    );
  }

  if (status === 'denied' || status === 'checking') {
    const isChecking = status === 'checking';
    const hasError = Boolean(errorReason);
    return (
      <Surface tone="canvas" padding="lg" className="flex min-h-screen items-center justify-center">
        <Card variant="default" padding="lg" shadow="2xl" className="w-full max-w-sm text-center">
          <Surface tone="destructive" radius="full" className="mx-auto mb-3 flex h-12 w-12 items-center justify-center">
            <Lock className="h-6 w-6" />
          </Surface>
          <h1 className="text-lg font-semibold tracking-tight text-foreground-strong">Controle Remoto</h1>
          {hasError && (
            <p role="alert" className="mt-2 text-sm font-medium text-destructive-foreground">
              {errorReason}
            </p>
          )}
          <p className="mt-1.5 text-xs text-subtle-foreground">
            No computador principal, abra Ferramentas → Controle Remoto para ver o QR Code ou código de acesso.
          </p>
          <form
            onSubmit={event => {
              event.preventDefault();
              submitToken();
            }}
            className="mt-5 flex flex-col gap-2.5"
          >
            <Input
              size="lg"
              value={draftToken}
              disabled={isChecking}
              aria-invalid={hasError || undefined}
              onChange={event => setDraftToken(event.target.value)}
              placeholder="Digite o código de acesso..."
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
            />
            <Button type="submit" variant="accent" size="lg" disabled={isChecking || !draftToken.trim()}>
              {isChecking && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isChecking ? 'Verificando...' : 'Conectar'}</span>
            </Button>
          </form>
        </Card>
      </Surface>
    );
  }

  return <>{children(dispatchAuthenticated)}</>;
}
