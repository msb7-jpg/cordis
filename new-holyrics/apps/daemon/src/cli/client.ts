/**
 * @module lumen/daemon/cli/client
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
\x1b[1m\x1b[36mCordis CLI (lumen)\x1b[0m - Controle Headless de Projeção Litúrgica

\x1b[1mUSO:\x1b[0m
  lumen <categoria|comando> [subcomando] [argumentos...] [opções]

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
    lumen nav next               Avança para o próximo slide
    lumen nav prev               Retorna ao slide anterior
    lumen nav goto <índice>      Navega para slide específico
    lumen nav clear              Limpa o conteúdo do telão

  \x1b[33moutput\x1b[0m
    lumen output blackout        Alterna tela preta total
    lumen output clear-text      Alterna ocultação de texto
    lumen output clear-bg        Alterna fundo preto sólido
    lumen output freeze          Alterna congelamento de tela
    lumen output clear           Desativa todos os controles de saída ativos

  \x1b[33msong\x1b[0m
    lumen song search <termo>    Busca músicas no banco offline FTS5
    lumen song play <id> [idx]   Projeta uma música pelo ID no slide indicado

  \x1b[33mbible\x1b[0m
    lumen bible quick <ref>      Busca rápida por referência (ex: "jo 3 16")
    lumen bible search <termo>   Busca textual no acervo bíblico
    lumen bible project <v> <l> <c> <versículo>  Projeta versículo específico

  \x1b[33mliturgy\x1b[0m
    lumen liturgy show           Exibe o roteiro do culto ativo (culto.json)
    lumen liturgy quick-text <t> Projeta texto livre de emergência imediatamente
    lumen liturgy add-note <t>   Adiciona nota ao roteiro e projeta imediatamente
    lumen liturgy remove <id>    Remove um item do roteiro pelo ID

  \x1b[33mautomation\x1b[0m
    lumen automation list        Lista todos os fluxos de automação configurados
    lumen automation get <id>    Exibe nós e arestas de um fluxo específico
    lumen automation run [id]    Executa/testa um fluxo ou gatilho padrão
    lumen automation logs        Exibe o histórico de execuções (alias: history)
    lumen automation node <f> <n> Inspeciona configuração e I/O recente de um nó
    lumen automation status      Exibe o grafo ativo e status do OBS v5
    lumen automation trigger <t> Dispara gatilho de teste (ex: ON_SLIDE_CHANGE)

  \x1b[33mkeymap\x1b[0m
    lumen keymap list            Lista todos os atalhos declarativos ativos
    lumen keymap reset           Restaura atalhos para padrões de fábrica

  \x1b[33mmedia\x1b[0m
    lumen media list [tipo]      Lista itens de mídia (todos, video, image)
    lumen media bg <id>          Aplica item como fundo da projeção no telão

  \x1b[33maudio\x1b[0m
    lumen audio playlists        Lista as playlists litúrgicas de áudio ativas

  \x1b[33mstage\x1b[0m
    lumen stage alert <texto>    Envia alerta Lower Third para telão/palco
    lumen stage countdown <seg>  Inicia cronômetro regressivo de culto
    lumen stage message <texto>  Envia mensagem privada ao monitor do pastor

  \x1b[33mremote\x1b[0m
    lumen remote info            Exibe tokens e URLs LAN para pareamento mobile

\x1b[1mOPÇÕES:\x1b[0m
  -j, --json                     Retorna a saída formatada em JSON estruturado
  --url <daemonUrl>              URL do daemon Cordis (padrão: http://localhost:4040)
  -h, --help                     Exibe este manual
`);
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
  const target = `${context.baseUrl}${path}`;
  try {
    const response = await fetch(target, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {}),
      },
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorBody}`);
    }

    return (await response.json()) as T;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (context.isJson) {
      console.error(JSON.stringify({ ok: false, error: msg }));
    } else {
      console.error(`\x1b[31m[Erro]\x1b[0m Falha ao comunicar com o daemon (${context.baseUrl}): ${msg}`);
      console.error('Certifique-se de que o daemon está ativo: bun run dev:daemon');
    }
    process.exit(1);
  }
}

/**
 * Despacha um comando para a FSM da projeção.
 *
 * @param context - Contexto de execução do CLI.
 * @param command - Objeto do comando de ação.
 */
export async function dispatchFsm(context: CliContext, command: Record<string, unknown>): Promise<void> {
  const result = await requestApi<{ ok: boolean; data: { mode: string; foreground: { slideIndex: number } } }>(
    context,
    '/api/fsm/dispatch',
    {
      method: 'POST',
      body: JSON.stringify({ command }),
    },
  );

  if (context.isJson) {
    console.log(JSON.stringify(result));
  } else {
    console.log(`\x1b[32m✔\x1b[0m Comando \x1b[1m${String(command.type)}\x1b[0m despachado com sucesso.`);
    console.log(
      `  Modo Atual: \x1b[36m${result.data.mode}\x1b[0m | Slide: \x1b[33m${result.data.foreground.slideIndex}\x1b[0m`,
    );
  }
}
