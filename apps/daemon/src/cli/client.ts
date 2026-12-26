/**
 * @module cordis/daemon/cli/client
 * @description Cliente HTTP, helpers de despacho FSM e texto de ajuda do CLI headless do Cordis.
 */

/**
 * Contexto compartilhado pelos manipuladores de comandos do CLI.
 */
export interface CliContext {
  baseUrl: string;
  isJson: boolean;
  positionals: string[];
  primary: string;
  secondary: string;
  tertiary: string;
}

/**
 * Manipulador assíncrono de um grupo de subcomandos do CLI.
 */
export type CliCommandHandler = (context: CliContext) => Promise<boolean>;

/**
 * Exibe manual de ajuda do CLI no terminal.
 */
export function printHelp(): void {
  console.log(`
\x1b[1m\x1b[36mCordis CLI\x1b[0m - Controle Headless de Projeção

\x1b[1mUSO:\x1b[0m
  cordis <categoria|comando> [subcomando] [argumentos...] [opções]

\x1b[1mCOMANDOS DIRETOS (ATALHOS STREAM DECK):\x1b[0m
  next                           Avança para o próximo slide
  prev                           Retorna ao slide anterior
  goto <índice>                  Salta para o slide de índice informado
  clear                          Limpa o telão (retorna a tela vazia)
  blackout                       Alterna modo Blackout (tela preta instantânea)
  clear-text                     Alterna ocultar texto (mantém vídeo de fundo)
  clear-bg                       Alterna ocultar vídeo (mantém texto legível)
  freeze                         Alterna congelamento do quadro da projeção
  status                         Consulta a telemetria do daemon e telão

\x1b[1mSUBCOMANDOS POR FATIA:\x1b[0m
  \x1b[33mnav\x1b[0m
    cordis nav next              Avança para o próximo slide
    cordis nav prev              Retorna ao slide anterior
    cordis nav goto <índice>     Navega para slide específico
    cordis nav clear             Limpa o conteúdo do telão

  \x1b[33moutput\x1b[0m
    cordis output blackout       Alterna tela preta total
    cordis output clear-text     Alterna ocultação de texto
    cordis output clear-bg       Alterna fundo preto sólido
    cordis output freeze         Alterna congelamento de tela
    cordis output clear          Desativa todos os controles de saída ativos

  \x1b[33msong\x1b[0m
    cordis song search <termo>   Busca músicas no banco offline FTS5
    cordis song play <id> [idx]  Projeta uma música pelo ID no slide indicado

  \x1b[33mbible\x1b[0m
    cordis bible quick <ref>     Busca rápida por referência (ex: "jo 3 16")
    cordis bible search <termo>  Busca textual no acervo bíblico
    cordis bible project <v> <l> <c> <versículo>  Projeta versículo específico

  \x1b[33mliturgy\x1b[0m
    cordis liturgy show          Exibe o roteiro do culto ativo (culto.json)
    cordis liturgy quick-text <t> Projeta texto livre de emergência imediatamente
    cordis liturgy add-note <t>  Adiciona nota ao roteiro e projeta imediatamente
    cordis liturgy remove <id>   Remove um item do roteiro pelo ID

  \x1b[33mautomation\x1b[0m
    cordis automation list       Lista todos os fluxos de automação configurados
    cordis automation get <id>   Exibe nós e arestas de um fluxo específico
    cordis automation run [id]   Executa/testa um fluxo ou gatilho padrão
    cordis automation logs       Exibe o histórico de execuções (alias: history)
    cordis automation node <f> <n> Inspeciona configuração e I/O recente de um nó
    cordis automation status     Exibe o grafo ativo e status do OBS v5
    cordis automation trigger <t> Dispara gatilho de teste (ex: ON_SLIDE_CHANGE)

  \x1b[33mkeymap\x1b[0m
    cordis keymap list           Lista todos os atalhos declarativos ativos
    cordis keymap reset          Restaura atalhos para padrões de fábrica

  \x1b[33mmedia\x1b[0m
    cordis media list [tipo]     Lista itens de mídia (todos, video, image)
    cordis media bg <id>         Aplica item como fundo da projeção no telão

  \x1b[33maudio\x1b[0m
    cordis audio playlists       Lista as playlists litúrgicas de áudio ativas

  \x1b[33mstage\x1b[0m
    cordis stage alert <texto>   Envia alerta Lower Third para telão/palco
    cordis stage countdown <seg> Inicia cronômetro regressivo de culto
    cordis stage message <texto> Envia mensagem privada ao monitor do pastor

  \x1b[33mremote\x1b[0m
    cordis remote info           Exibe tokens e URLs LAN para pareamento mobile

\x1b[1mOPÇÕES:\x1b[0m
  -j, --json                     Retorna a saída formatada em JSON estruturado
  --url <daemonUrl>              URL do daemon Cordis (padrão: http://localhost:4040)
  -h, --help                     Exibe este manual
`);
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
