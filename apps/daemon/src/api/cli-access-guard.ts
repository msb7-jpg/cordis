/**
 * @module cordis/daemon/api/cli-access-guard
 * @description Guarda de autorização loopback, nonce de sessão da UI do operador e gate opt-in da CLI.
 */

import { timingSafeEqual } from 'node:crypto';
import type { Server } from 'bun';
import { CliErrorCode, DEFAULT_CLI_CONFIG, type WsClientCounts } from '@slices/navigation/contracts/cli-contracts';
import type { ApiContext } from './context';
import { jsonResponse } from './context';

const LOOPBACK_ADDRESSES: ReadonlySet<string> = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const LOOPBACK_HOSTNAMES: ReadonlySet<string> = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

/**
 * Nome do cabeçalho HTTP usado pela UI do operador conectada para comprovar sessão WS ativa.
 */
export const OPERATOR_SESSION_HEADER = 'X-Cordis-Ui-Session' as const;

/**
 * Nome do cabeçalho HTTP opcional usado pelo controle remoto autenticado (`operator`).
 */
export const REMOTE_TOKEN_HEADER = 'X-Cordis-Remote-Token' as const;

/**
 * Verifica se o endereço IP de origem da requisição pertence à interface de loopback local.
 *
 * @param address - Endereço IP reportado pelo servidor HTTP/WS.
 * @returns Verdadeiro se for loopback local.
 */
function isLoopbackAddress(address: string | undefined | null): boolean {
  if (!address) return false;
  return LOOPBACK_ADDRESSES.has(address);
}

/**
 * Verifica se uma requisição HTTP partiu do próprio computador (loopback).
 * Quando `requestIP` não está disponível (ex.: testes unitários com `router.handle`), valida pelo hostname da URL.
 *
 * @param request - Requisição HTTP recebida.
 * @param serverInstance - Instância opcional do servidor Bun.
 * @returns Verdadeiro se a origem for loopback.
 */
export function isLoopbackRequest(request: Request, serverInstance?: Server<unknown>): boolean {
  if (serverInstance && typeof serverInstance.requestIP === 'function') {
    const remote = serverInstance.requestIP(request);
    if (remote?.address) {
      return isLoopbackAddress(remote.address);
    }
  }
  try {
    const hostname = new URL(request.url).hostname.toLowerCase();
    return LOOPBACK_HOSTNAMES.has(hostname);
  } catch {
    return false;
  }
}

function constantTimeEquals(left: string, right: string): boolean {
  const leftBuf = Buffer.from(left, 'utf-8');
  const rightBuf = Buffer.from(right, 'utf-8');
  if (leftBuf.length !== rightBuf.length) {
    return false;
  }
  return timingSafeEqual(leftBuf, rightBuf);
}

function hasValidOperatorSession(request: Request, context: ApiContext): boolean {
  const expectedNonce = context.operatorSessionNonce;
  const providedNonce = request.headers.get(OPERATOR_SESSION_HEADER);
  if (!expectedNonce || !providedNonce) return false;
  return constantTimeEquals(providedNonce, expectedNonce);
}

function hasValidOperatorRemoteToken(request: Request, context: ApiContext): boolean {
  if (!context.remoteAuth) return false;
  const providedToken = request.headers.get(REMOTE_TOKEN_HEADER);
  if (!providedToken) return false;
  const result = context.remoteAuth.verifyToken(providedToken);
  return result.valid && result.role === 'operator';
}

/**
 * Retorna a contagem atual de clientes WebSocket conectados ao daemon.
 *
 * @param context - Contexto global da API.
 * @returns Contagem discriminada por tipo de cliente.
 */
export function resolveClientCounts(context: ApiContext): WsClientCounts {
  if (context.getClientCounts) {
    return context.getClientCounts();
  }
  return { total: 0, operator: 0, projector: 0, stage: 0, broadcast: 0 };
}

/**
 * Garante que rotas administrativas (`/api/cli/config`, `/api/remote/info|rotate|config`) sejam acessadas apenas em loopback.
 *
 * @param request - Requisição HTTP.
 * @param serverInstance - Instância do servidor Bun.
 * @returns Resposta `403` se negada, ou `null` se permitida.
 */
export function requireLoopbackAccess(request: Request, serverInstance?: Server<unknown>): Response | null {
  if (isLoopbackRequest(request, serverInstance)) {
    return null;
  }
  return jsonResponse(
    {
      ok: false,
      code: CliErrorCode.LOOPBACK_ONLY,
      error: 'Acesso administrativo permitido apenas no computador principal.',
    },
    403,
  );
}

/**
 * Autoriza mutações diretas da CLI (`/api/fsm/dispatch`).
 * Aplica: loopback → `cli.enabled === true` → janela do operador aberta (`operator > 0`).
 *
 * @param request - Requisição HTTP recebida.
 * @param serverInstance - Instância do servidor Bun.
 * @param context - Contexto da API contendo `cliConfigRepo` e `getClientCounts`.
 * @returns Resposta `403` se bloqueada, ou `null` se autorizada.
 */
export function authorizeCliMutation(
  request: Request,
  serverInstance: Server<unknown> | undefined,
  context: ApiContext,
): Response | null {
  if (!isLoopbackRequest(request, serverInstance)) {
    return jsonResponse(
      {
        ok: false,
        code: CliErrorCode.LOOPBACK_ONLY,
        error: 'Acesso direto permitido apenas nesta máquina. Use /remote com token na rede local.',
      },
      403,
    );
  }

  const cliConfig = context.cliConfigRepo ? context.cliConfigRepo.getConfig() : DEFAULT_CLI_CONFIG;
  if (!cliConfig.enabled) {
    return jsonResponse(
      {
        ok: false,
        code: CliErrorCode.CLI_DISABLED,
        error: 'CLI desativada. Ative em Ferramentas → Linha de Comando (CLI).',
      },
      403,
    );
  }

  const clientCounts = resolveClientCounts(context);
  if (clientCounts.operator <= 0) {
    return jsonResponse(
      {
        ok: false,
        code: CliErrorCode.OPERATOR_UI_CLOSED,
        error: 'Abra a janela do operador do Cordis para executar comandos da CLI.',
      },
      403,
    );
  }

  return null;
}

/**
 * Autoriza rotas de mutação compartilhadas entre a UI do operador, o controle remoto autenticado e a CLI
 * (ex.: `/api/stage/alert`, `/api/liturgy/quick-text`).
 *
 * @param request - Requisição HTTP recebida.
 * @param serverInstance - Instância do servidor Bun.
 * @param context - Contexto da API.
 * @returns Resposta `403` se bloqueada, ou `null` se autorizada.
 */
export function authorizeSharedMutation(
  request: Request,
  serverInstance: Server<unknown> | undefined,
  context: ApiContext,
): Response | null {
  const isLoopback = isLoopbackRequest(request, serverInstance);
  const providedSessionHeader = request.headers.get(OPERATOR_SESSION_HEADER);
  if (isLoopback && hasValidOperatorSession(request, context)) {
    return null;
  }
  if (hasValidOperatorRemoteToken(request, context)) {
    return null;
  }
  if (isLoopback && providedSessionHeader !== null) {
    return jsonResponse(
      {
        ok: false,
        code: CliErrorCode.UI_SESSION_INVALID,
        error: 'Sessão do operador expirada ou inválida. Aguarde a reconexão e tente novamente.',
      },
      403,
    );
  }
  return authorizeCliMutation(request, serverInstance, context);
}
