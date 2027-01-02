/**
 * @module cordis/daemon/cli/system-commands
 * @description Registro Commander de comandos CLI para atalhos, mídia, áudio, palco e controle remoto.
 */

import type { Command } from 'commander';
import type { CliContext } from './client';
import { dispatchFsm, exitWithCliError, parseStrictNonNegativeInt, requestApi, resolveCliContext } from './client';

const MEDIA_TYPE_VIDEO = 'VIDEO' as const;

interface MediaListOptions {
  q?: string;
  scope?: string;
  folder?: string;
  type?: string;
}

async function handleMediaList(
  context: CliContext,
  positionalType: string | undefined,
  options: MediaListOptions,
): Promise<void> {
  const params = new URLSearchParams();
  const effectiveType = options.type ?? positionalType;
  if (effectiveType) params.set('type', effectiveType.toUpperCase());
  if (options.scope) params.set('scope', options.scope.toUpperCase());
  if (options.q) params.set('q', options.q);
  if (options.folder) params.set('folder', options.folder);
  const queryString = params.toString();
  const endpoint = queryString ? `/api/media?${queryString}` : '/api/media';

  const result = await requestApi<{
    ok: boolean;
    data: Array<{ id: string; name: string; type: string; scope?: string; folder?: string; resolution?: string }>;
  }>(context, endpoint);

  if (context.isJson) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  console.log('\n\x1b[1m--- ACERVO DE MÍDIAS DO CORDIS ---\x1b[0m');
  for (const mediaItem of result.data) {
    const folderSuffix = mediaItem.folder ? ` (${mediaItem.folder})` : '';
    console.log(
      `  [\x1b[33m${mediaItem.type.padEnd(5)}\x1b[0m] \x1b[1m${mediaItem.name}\x1b[0m${folderSuffix} (ID: ${mediaItem.id})`,
    );
  }
  console.log();
}

async function handleAudioPlaylists(context: CliContext): Promise<void> {
  const result = await requestApi<{
    ok: boolean;
    data: Array<{ id: string; name: string; tracks: Array<{ title: string }> }>;
  }>(context, '/api/media/audio/playlists');
  if (context.isJson) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  console.log('\n\x1b[1m--- PLAYLISTS LITÚRGICAS DE ÁUDIO ---\x1b[0m');
  for (const playlist of result.data) {
    console.log(`  \x1b[33m${playlist.name}\x1b[0m (ID: ${playlist.id}) - ${playlist.tracks.length} faixa(s)`);
  }
  console.log();
}

async function handleRemoteInfo(context: CliContext): Promise<void> {
  const result = await requestApi<{
    ok: boolean;
    data: {
      lanIp: string;
      port: number;
      preacherUrl: string;
      operatorUrl: string;
      stageUrl: string;
    };
  }>(context, '/api/remote/info');
  if (context.isJson) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  const info = result.data;
  console.log('\n\x1b[1m--- ACESSO REMOTO LAN (QR / TOKENS) ---\x1b[0m');
  console.log(`Pregador (Passador):  \x1b[36m${info.preacherUrl}\x1b[0m`);
  console.log(`Operador Mobile:      \x1b[33m${info.operatorUrl}\x1b[0m`);
  console.log(`Stage View (Palco):   \x1b[32m${info.stageUrl}\x1b[0m\n`);
}

function registerKeymapCommands(program: Command): void {
  const keymap = program.command('keymap').description('Atalhos declarativos de teclado');
  keymap
    .command('list')
    .description('Lista todos os atalhos declarativos ativos')
    .action(async (_opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const result = await requestApi<{
        ok: boolean;
        data: { bindings: Array<{ id: string; action: string; combo: string; description: string }> };
      }>(context, '/api/keymap');
      if (context.isJson) {
        console.log(JSON.stringify(result, null, 2));
        return;
      }
      console.log('\n\x1b[1m--- ATALHOS DE TECLADO REGISTRADOS (keybindings.json) ---\x1b[0m');
      for (const binding of result.data.bindings) {
        console.log(
          `  \x1b[33m${binding.combo.padEnd(22)}\x1b[0m → \x1b[1m${binding.action.padEnd(18)}\x1b[0m (${binding.description})`,
        );
      }
      console.log();
    });

  keymap
    .command('reset')
    .description('Restaura atalhos para padrões de fábrica')
    .action(async (_opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const result = await requestApi<{ ok: boolean; message: string }>(context, '/api/keymap/reset', {
        method: 'POST',
      });
      console.log(context.isJson ? JSON.stringify(result) : `\x1b[32m✔\x1b[0m ${result.message}`);
    });
}

function registerMediaCommands(program: Command): void {
  const media = program
    .command('media')
    .description('Consulta de mídias e aplicação de fundo de projeção')
    .action(async (_opts, cmd: Command) => {
      await handleMediaList(resolveCliContext(cmd), undefined, {});
    });

  media
    .command('list [tipo]')
    .description('Lista itens de mídia com filtros opcionais')
    .option('--type <tipo>', 'Tipo de mídia (image, video, audio)')
    .option('--scope <escopo>', 'Escopo (MEDIA, WORSHIP_BG, BIBLE_BG)')
    .option('--q <termo>', 'Busca por nome, nome de arquivo bruto (ex.: _azul), ID ou pasta')
    .option('--folder <pasta>', 'Filtra por pasta relativa')
    .action(async (positionalType: string | undefined, options: MediaListOptions, cmd: Command) => {
      await handleMediaList(resolveCliContext(cmd), positionalType, options);
    });

  media
    .command('bg <mediaId>')
    .description('Aplica item como fundo da projeção no telão')
    .action(async (mediaId: string, _opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const mediaResult = await requestApi<{ ok: boolean; data: { id: string; path: string; type: string } }>(
        context,
        `/api/media/${encodeURIComponent(mediaId)}`,
      );
      const isVideo = mediaResult.data.type === MEDIA_TYPE_VIDEO;
      await dispatchFsm(context, {
        type: 'SET_BACKGROUND',
        background: {
          type: isVideo ? 'video' : 'image',
          source: `/api/media/stream/${encodeURIComponent(mediaResult.data.id)}`,
          loop: isVideo,
          muted: true,
        },
      });
    });
}

function registerStageCommands(program: Command): void {
  const stage = program.command('stage').description('Alertas, cronômetros e recados ao palco');

  stage
    .command('alert <texto...>')
    .description('Envia alerta Lower Third para telão/palco')
    .action(async (textParts: string[], _opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const text = textParts.join(' ');
      const result = await requestApi<{ ok: boolean; data: { id: string; message: string } }>(
        context,
        '/api/stage/alert',
        {
          method: 'POST',
          body: JSON.stringify({ label: 'AVISO', message: text, durationSeconds: 15, position: 'bottom' }),
        },
      );
      console.log(
        context.isJson
          ? JSON.stringify(result)
          : `\x1b[32m✔\x1b[0m Alerta Lower Third enfileirado: "${result.data.message}"`,
      );
    });

  stage
    .command('countdown [segundos]')
    .description('Inicia cronômetro regressivo de culto')
    .action(async (rawSeconds: string | undefined, _opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const durationSeconds = rawSeconds ? parseStrictNonNegativeInt(rawSeconds) : 300;
      if (durationSeconds === null || durationSeconds < 1 || durationSeconds > 86400) {
        exitWithCliError(
          context,
          'INVALID_ARGUMENT',
          'Informe uma duração inteira entre 1 e 86400 segundos. Ex: cordis stage countdown 300',
        );
      }
      const result = await requestApi<{ ok: boolean; data: { durationSeconds: number } }>(context, '/api/stage/timer', {
        method: 'POST',
        body: JSON.stringify({
          action: 'start',
          mode: 'DURATION',
          durationSeconds,
          label: 'Início do Culto',
          projectOnScreen: true,
        }),
      });
      console.log(
        context.isJson
          ? JSON.stringify(result)
          : `\x1b[32m✔\x1b[0m Cronômetro iniciado (${result.data.durationSeconds}s).`,
      );
    });

  stage
    .command('message <texto...>')
    .description('Envia mensagem privada ao monitor do pastor')
    .action(async (textParts: string[], _opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const text = textParts.join(' ');
      const result = await requestApi<{ ok: boolean; data: { id: string; message: string } | null }>(
        context,
        '/api/stage/pastor-message',
        {
          method: 'POST',
          body: JSON.stringify({ message: text, level: 'urgent' }),
        },
      );
      console.log(
        context.isJson
          ? JSON.stringify(result)
          : `\x1b[32m✔\x1b[0m Mensagem enviada ao monitor de palco: "${result.data?.message ?? ''}"`,
      );
    });
}

/**
 * Registra comandos de sistema (`keymap`, `media`, `audio`, `stage` e `remote`).
 *
 * @param program - Instância raiz do Commander.
 */
export function registerSystemCommands(program: Command): void {
  registerKeymapCommands(program);
  registerMediaCommands(program);

  const audio = program
    .command('audio')
    .description('Playlists litúrgicas de áudio')
    .action(async (_opts, cmd: Command) => {
      await handleAudioPlaylists(resolveCliContext(cmd));
    });
  audio
    .command('playlists')
    .description('Lista as playlists litúrgicas de áudio ativas')
    .action(async (_opts, cmd: Command) => {
      await handleAudioPlaylists(resolveCliContext(cmd));
    });

  registerStageCommands(program);

  const remote = program
    .command('remote')
    .description('Tokens e URLs de acesso remoto na rede local')
    .action(async (_opts, cmd: Command) => {
      await handleRemoteInfo(resolveCliContext(cmd));
    });
  remote
    .command('info')
    .description('Exibe tokens e URLs LAN para pareamento mobile')
    .action(async (_opts, cmd: Command) => {
      await handleRemoteInfo(resolveCliContext(cmd));
    });
}
