/**
 * @module cordis/daemon/cli/client
 * @description Cliente HTTP, helpers de contexto Commander, despacho FSM e utilitários de erro do CLI headless.
 */

import type { Command } from 'commander';
import { readRuntimeBaseUrl } from '../runtime-state';

/**
 * Contexto compartilhado pelos manipuladores de comandos do CLI.
 */
export interface CliContext {
  baseUrl: string;
  isJson: boolean;
}

interface GlobalCliOptions {
  json?: boolean;
  url?: string;
}

interface CliErrorEnvelope {
  code?: string;
  error?: string;
}

interface CliDispatchResponse {
  ok: boolean;
  data: { mode: string; foreground: { slideIndex: number } };
  clientCounts?: { total: number; operator: number; projector: number; stage: number; broadcast: number };
}

/**
 * Extrai as opções globais (`--json` e `--url`) a partir de um comando Commander.
 *
 * @param command - Instância do subcomando executado pelo Commander.
 * @returns Contexto normalizado para chamadas HTTP e formatação de saída.
 */
export function resolveCliContext(command: Command): CliContext {
  const globals = command.optsWithGlobals<GlobalCliOptions>();
  const url = typeof globals.url === 'string' && globals.url.trim() ? globals.url.trim() : readRuntimeBaseUrl();
  return {
    baseUrl: url,
    isJson: Boolean(globals.json),
  };
}

/**
 * Extrai um `CliContext` de fallback a partir dos argumentos brutos quando o parsing falha antes de executar uma action.
 *
 * @param rawArgs - Argumentos brutos recebidos pela CLI.
 * @returns Contexto mínimo para formatação de erros.
 */
export function resolveFallbackContext(rawArgs: string[]): CliContext {
  const urlFlagIdx = rawArgs.indexOf('--url');
  const rawUrl = urlFlagIdx >= 0 ? rawArgs[urlFlagIdx + 1] : undefined;
  return {
    baseUrl: rawUrl && rawUrl.trim() ? rawUrl.trim() : readRuntimeBaseUrl(),
    isJson: rawArgs.includes('--json') || rawArgs.includes('-j'),
  };
}

/**
 * Encerra a CLI com código de saída 1 respeitando o formato `--json`.
 *
 * @param context - Contexto de execução da CLI.
 * @param code - Código estruturado do erro.
 * @param message - Mensagem legível para o operador.
 */
export function exitWithCliError(context: CliContext, code: string, message: string): never {
  if (context.isJson) {
    process.stderr.write(`${JSON.stringify({ ok: false, code, error: message })}\n`);
  } else {
    console.error(`\x1b[31m[Erro]\x1b[0m ${message}`);
  }
  process.exit(1);
}

/**
 * Converte uma string exclusivamente numérica em inteiro não-negativo (rejeita `"2abc"`, `"-1"`, `"1.5"`, `""`).
 *
 * @param rawValue - Argumento textual informado pelo usuário.
 * @returns Inteiro válido ou `null` quando inválido.
 */
export function parseStrictNonNegativeInt(rawValue: string): number | null {
  const trimmed = rawValue.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function parseErrorResponse(rawBody: string, status: number): CliErrorEnvelope {
  try {
    return JSON.parse(rawBody) as CliErrorEnvelope;
  } catch {
    return { error: rawBody || `HTTP ${status}` };
  }
}

function parseSuccessJson<T>(context: CliContext, path: string, status: number, rawBody: string): T {
  try {
    return JSON.parse(rawBody) as T;
  } catch {
    exitWithCliError(context, 'INVALID_RESPONSE', `Resposta inválida (não-JSON) recebida de ${path} (HTTP ${status}).`);
  }
}

/**
 * Verifica se o daemon está acessível, se a CLI está habilitada e se a janela do operador está aberta.
 *
 * @param context - Contexto de execução da CLI.
 */
export async function verifyCliReady(context: CliContext): Promise<void> {
  const result = await requestApi<{
    ok: boolean;
    data: {
      config: { enabled: boolean };
      clientCounts: { operator: number };
    };
  }>(context, '/api/cli/config', {
    signal: AbortSignal.timeout(1500),
  });

  if (!result.data.config.enabled) {
    exitWithCliError(context, 'CLI_DISABLED', 'CLI desativada. Ative em Ferramentas → Linha de Comando (CLI).');
  }
  if (result.data.clientCounts.operator <= 0) {
    exitWithCliError(
      context,
      'OPERATOR_UI_CLOSED',
      'Abra a janela do operador do Cordis para executar comandos da CLI.',
    );
  }
}

/**
 * Utilitário de requisição HTTP para a API do Daemon.
 *
 * @param context - Contexto de execução do CLI com URL base e formato de saída.
 * @param path - Rota da API REST.
 * @param options - Opções de fetch.
 * @returns Resposta formatada em JSON.
 */
export async function requestApi<T = unknown>(context: CliContext, path: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${context.baseUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {}),
      },
    });
  } catch {
    exitWithCliError(
      context,
      'DAEMON_UNREACHABLE',
      'Cordis não está aberto. Abra o aplicativo Cordis e tente novamente.',
    );
  }

  const rawBody = await response.text();
  if (!response.ok) {
    const parsedError = parseErrorResponse(rawBody, response.status);
    exitWithCliError(
      context,
      parsedError.code || `HTTP_${response.status}`,
      parsedError.error || `HTTP ${response.status}`,
    );
  }

  return parseSuccessJson<T>(context, path, response.status, rawBody);
}

/**
 * Despacha um comando para a FSM da projeção.
 *
 * @param context - Contexto de execução do CLI.
 * @param command - Objeto do comando de ação.
 */
export async function dispatchFsm(context: CliContext, command: Record<string, unknown>): Promise<void> {
  const result = await requestApi<CliDispatchResponse>(context, '/api/fsm/dispatch', {
    method: 'POST',
    body: JSON.stringify({ command }),
  });

  const hasProjectorWarning = result.clientCounts !== undefined && result.clientCounts.projector === 0;
  if (context.isJson) {
    const payload = hasProjectorWarning ? { ...result, warnings: ['NO_PROJECTOR_CONNECTED'] } : result;
    console.log(JSON.stringify(payload));
  } else {
    console.log(`\x1b[32m✔\x1b[0m Comando \x1b[1m${String(command.type)}\x1b[0m despachado com sucesso.`);
    console.log(
      `  Modo Atual: \x1b[36m${result.data.mode}\x1b[0m | Slide: \x1b[33m${result.data.foreground.slideIndex}\x1b[0m`,
    );
    if (hasProjectorWarning) {
      console.log('  \x1b[33mAviso:\x1b[0m nenhum telão (/projector) conectado.');
    }
  }
}
