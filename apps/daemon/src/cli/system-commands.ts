/**
 * @module cordis/daemon/cli/system-commands
 * @description Comandos CLI para automação, atalhos, mídia, áudio, palco e controle remoto.
 */

import type { CliCommandHandler, CliContext } from './client';
import { dispatchFsm, requestApi } from './client';

const MEDIA_TYPE_VIDEO = 'VIDEO' as const;

const AUTOMATION_SUBCOMMANDS: Record<string, CliCommandHandler> = {
  status: async context => {
    const result = await requestApi<{
      ok: boolean;
      data: {
        graph: { enabled: boolean; nodes: Array<unknown> };
        obsStatus: { connected: boolean; host: string; port: number };
      };
    }>(context, '/api/automation');
    if (context.isJson) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.log('\n\x1b[1m--- AUTOMAÇÃO LITÚRGICA (DAG) ---\x1b[0m');
      console.log(
        `Status do Grafo:   ${result.data.graph.enabled ? '\x1b[32mAtivo\x1b[0m' : '\x1b[31mDesativado\x1b[0m'}`,
      );
      console.log(`Total de Nós:      \x1b[33m${result.data.graph.nodes.length}\x1b[0m`);
      console.log(
        `OBS WebSocket v5:  ${result.data.obsStatus.connected ? `\x1b[32mConectado\x1b[0m (${result.data.obsStatus.host}:${result.data.obsStatus.port})` : '\x1b[31mDesconectado\x1b[0m'}\n`,
      );
    }
    return true;
  },
  trigger: async context => {
    const triggerType = context.tertiary || 'ON_SLIDE_CHANGE';
    const result = await requestApi<{ ok: boolean; message: string }>(context, '/api/automation/test-trigger', {
      method: 'POST',
      body: JSON.stringify({ triggerType }),
    });
    if (context.isJson) {
      console.log(JSON.stringify(result));
    } else {
      console.log(`\x1b[32m✔\x1b[0m Gatilho ${triggerType} disparado no motor DAG.`);
    }
    return true;
  },
};

const KEYMAP_SUBCOMMANDS: Record<string, CliCommandHandler> = {
  list: async context => {
    const result = await requestApi<{
      ok: boolean;
      data: { bindings: Array<{ id: string; action: string; combo: string; description: string }> };
    }>(context, '/api/keymap');
    if (context.isJson) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.log('\n\x1b[1m--- ATALHOS DE TECLADO REGISTRADOS (keybindings.json) ---\x1b[0m');
      for (const binding of result.data.bindings) {
        console.log(
          `  \x1b[33m${binding.combo.padEnd(22)}\x1b[0m → \x1b[1m${binding.action.padEnd(18)}\x1b[0m (${binding.description})`,
        );
      }
      console.log();
    }
    return true;
  },
  reset: async context => {
    const result = await requestApi<{ ok: boolean; message: string }>(context, '/api/keymap/reset', {
      method: 'POST',
    });
    if (context.isJson) {
      console.log(JSON.stringify(result));
    } else {
      console.log(`\x1b[32m✔\x1b[0m ${result.message}`);
    }
    return true;
  },
};

async function handleMediaList(context: CliContext): Promise<boolean> {
  const filterType = context.tertiary ? context.tertiary.toLowerCase() : '';
  const endpoint = filterType ? `/api/media?type=${encodeURIComponent(filterType)}` : '/api/media';
  const result = await requestApi<{
    ok: boolean;
    data: Array<{ id: string; name: string; type: string; resolution?: string }>;
  }>(context, endpoint);

  if (context.isJson) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log('\n\x1b[1m--- ACERVO DE MÍDIAS DO CORDIS ---\x1b[0m');
    for (const mediaItem of result.data) {
      console.log(
        `  [\x1b[33m${mediaItem.type.padEnd(5)}\x1b[0m] \x1b[1m${mediaItem.name}\x1b[0m (ID: ${mediaItem.id})`,
      );
    }
    console.log();
  }
  return true;
}

const MEDIA_SUBCOMMANDS: Record<string, CliCommandHandler> = {
  '': handleMediaList,
  list: handleMediaList,
  bg: async context => {
    const mediaId = context.tertiary;
    if (!mediaId) {
      console.error('Uso: cordis media bg <mediaId>');
      process.exit(1);
    }

    const mediaResult = await requestApi<{ ok: boolean; data: { id: string; path: string; type: string } }>(
      context,
      `/api/media/${encodeURIComponent(mediaId)}`,
    );

    const isVideo = mediaResult.data.type === MEDIA_TYPE_VIDEO;
    await dispatchFsm(context, {
      type: 'SET_BACKGROUND',
      background: {
        type: isVideo ? 'video' : 'image',
        source: mediaResult.data.path,
        loop: isVideo,
        muted: true,
      },
    });
    return true;
  },
};

async function handleAudioPlaylists(context: CliContext): Promise<boolean> {
  const result = await requestApi<{
    ok: boolean;
    data: Array<{ id: string; name: string; tracks: Array<{ title: string }> }>;
  }>(context, '/api/media/audio/playlists');
  if (context.isJson) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log('\n\x1b[1m--- PLAYLISTS LITÚRGICAS DE ÁUDIO ---\x1b[0m');
    for (const playlist of result.data) {
      console.log(`  \x1b[33m${playlist.name}\x1b[0m (ID: ${playlist.id}) - ${playlist.tracks.length} faixa(s)`);
    }
    console.log();
  }
  return true;
}

const AUDIO_SUBCOMMANDS: Record<string, CliCommandHandler> = {
  '': handleAudioPlaylists,
  playlists: handleAudioPlaylists,
};

const STAGE_SUBCOMMANDS: Record<string, CliCommandHandler> = {
  alert: async context => {
    const text = context.positionals.slice(2).join(' ');
    if (!text) {
      console.error('Uso: cordis stage alert "<texto do aviso>"');
      process.exit(1);
    }
    const result = await requestApi<{ id: string; text: string }>(context, '/api/stage/alert', {
      method: 'POST',
      body: JSON.stringify({
        text,
        durationSeconds: 15,
        position: 'BOTTOM',
        showOnProjector: true,
        showOnStage: true,
        showOnBroadcast: true,
      }),
    });
    if (context.isJson) {
      console.log(JSON.stringify(result));
    } else {
      console.log(`\x1b[32m✔\x1b[0m Alerta Lower Third enfileirado: "${result.text}"`);
    }
    return true;
  },
  countdown: async context => {
    const seconds = parseInt(context.tertiary || '300', 10);
    const result = await requestApi(context, '/api/stage/countdown', {
      method: 'POST',
      body: JSON.stringify({
        mode: 'DURATION',
        durationSeconds: Number.isNaN(seconds) ? 300 : seconds,
        label: 'Início do Culto',
        showOnProjectorOverlay: true,
        showOnStage: true,
        isRunning: true,
      }),
    });
    if (context.isJson) {
      console.log(JSON.stringify(result));
    } else {
      console.log(`\x1b[32m✔\x1b[0m Cronômetro iniciado (${seconds}s).`);
    }
    return true;
  },
  message: async context => {
    const text = context.positionals.slice(2).join(' ');
    if (!text) {
      console.error('Uso: cordis stage message "<mensagem ao pastor>"');
      process.exit(1);
    }
    const result = await requestApi<{ id: string; text: string }>(context, '/api/stage/message', {
      method: 'POST',
      body: JSON.stringify({
        text,
        urgent: true,
        durationSeconds: 60,
      }),
    });
    if (context.isJson) {
      console.log(JSON.stringify(result));
    } else {
      console.log(`\x1b[32m✔\x1b[0m Mensagem enviada ao monitor de palco: "${result.text}"`);
    }
    return true;
  },
};

async function handleRemoteInfo(context: CliContext): Promise<boolean> {
  const result = await requestApi<{
    lanIp: string;
    port: number;
    preacherUrl: string;
    operatorUrl: string;
    stageUrl: string;
  }>(context, '/api/remote/info');
  if (context.isJson) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log('\n\x1b[1m--- ACESSO REMOTO LAN (QR / TOKENS) ---\x1b[0m');
    console.log(`Pregador (Passador):  \x1b[36m${result.preacherUrl}\x1b[0m`);
    console.log(`Operador Mobile:      \x1b[33m${result.operatorUrl}\x1b[0m`);
    console.log(`Stage View (Palco):   \x1b[32m${result.stageUrl}\x1b[0m\n`);
  }
  return true;
}

const REMOTE_SUBCOMMANDS: Record<string, CliCommandHandler> = {
  '': handleRemoteInfo,
  info: handleRemoteInfo,
};

function createSubcommandDispatcher(subcommands: Record<string, CliCommandHandler>): CliCommandHandler {
  return async (context: CliContext) => {
    const handler = subcommands[context.secondary];
    return handler ? handler(context) : false;
  };
}

/**
 * Mapa de comandos CLI de sistema, automação, mídia, palco e acesso remoto.
 */
export const SYSTEM_COMMANDS: Record<string, CliCommandHandler> = {
  automation: createSubcommandDispatcher(AUTOMATION_SUBCOMMANDS),
  keymap: createSubcommandDispatcher(KEYMAP_SUBCOMMANDS),
  media: createSubcommandDispatcher(MEDIA_SUBCOMMANDS),
  audio: createSubcommandDispatcher(AUDIO_SUBCOMMANDS),
  stage: createSubcommandDispatcher(STAGE_SUBCOMMANDS),
  remote: createSubcommandDispatcher(REMOTE_SUBCOMMANDS),
};
