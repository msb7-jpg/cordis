/**
 * @module cordis/daemon/cli/content-commands
 * @description Comandos CLI para domínio musical (`song`), bíblico (`bible`) e litúrgico (`liturgy`).
 */

import type { CliCommandHandler, CliContext } from './client';
import { dispatchFsm, exitWithCliError, parseStrictNonNegativeInt, requestApi } from './client';
import { handlePptxCommand, LITURGY_BUILDER_SUBCOMMANDS } from './liturgy-builder-commands';

const SONG_SUBCOMMANDS: Record<string, CliCommandHandler> = {
  search: async context => {
    const query = context.positionals.slice(2).join(' ');
    if (!query) {
      exitWithCliError(context, 'INVALID_ARGUMENT', 'Uso: cordis song search <termo>');
    }
    const result = await requestApi<{ ok: boolean; data: Array<{ id: string; title: string; artist: string }> }>(
      context,
      `/api/songs?q=${encodeURIComponent(query)}`,
    );
    if (context.isJson) {
      console.log(JSON.stringify(result));
    } else {
      console.log(`\n\x1b[1mHinos encontrados para "${query}":\x1b[0m`);
      for (const song of result.data) {
        console.log(`  [\x1b[33m${song.id}\x1b[0m] \x1b[1m${song.title}\x1b[0m - ${song.artist}`);
      }
      console.log();
    }
    return true;
  },
  play: async context => {
    const songId = context.positionals[2];
    const rawSlideIdx = context.positionals[3];
    if (!songId) {
      exitWithCliError(context, 'INVALID_ARGUMENT', 'Uso: cordis song play <songId> [slideIndex]');
    }
    const parsedSlideIdx = rawSlideIdx === undefined ? 0 : parseStrictNonNegativeInt(rawSlideIdx);
    if (parsedSlideIdx === null) {
      exitWithCliError(context, 'INVALID_ARGUMENT', 'Informe um slideIndex inteiro >= 0. Ex: cordis song play id 0');
    }

    const songData = await requestApi<{
      ok: boolean;
      data: { id: string; title: string; sections: Array<{ lines: string[] }> };
    }>(context, `/api/songs/${encodeURIComponent(songId)}`);

    const sections = songData.data.sections;
    const slides = sections.map((section, index) => ({
      slideIndex: index,
      content: section.lines,
    }));
    const clampedIdx = slides.length > 0 ? Math.min(parsedSlideIdx, slides.length - 1) : 0;
    const initialLines = slides[clampedIdx]?.content ?? [];

    await dispatchFsm(context, {
      type: 'PRESENT_ITEM',
      itemId: songData.data.id,
      mode: 'SONG',
      foreground: {
        title: songData.data.title,
        content: initialLines,
        slides,
        slideIndex: clampedIdx,
        totalSlides: slides.length,
      },
    });
    return true;
  },
};

const BIBLE_SUBCOMMANDS: Record<string, CliCommandHandler> = {
  quick: async context => {
    const reference = context.positionals.slice(2).join(' ');
    if (!reference) {
      exitWithCliError(
        context,
        'INVALID_ARGUMENT',
        'Uso: cordis bible quick <referência> (ex: cordis bible quick jo 3 16)',
      );
    }
    const result = await requestApi<{
      ok: boolean;
      data: { reference: string; verses: Array<{ verse: number; text: string }> };
    }>(context, `/api/bible/lookup?ref=${encodeURIComponent(reference)}`);
    if (context.isJson) {
      console.log(JSON.stringify(result));
    } else {
      console.log(`\n\x1b[1m\x1b[36m${result.data.reference}\x1b[0m`);
      for (const verseItem of result.data.verses) {
        console.log(`${verseItem.verse}. "${verseItem.text}"`);
      }
      console.log();
    }
    return true;
  },
  search: async context => {
    const query = context.positionals.slice(2).join(' ');
    if (!query) {
      exitWithCliError(context, 'INVALID_ARGUMENT', 'Uso: cordis bible search <termo>');
    }
    const result = await requestApi<{
      ok: boolean;
      data: Array<{ bookName: string; chapter: number; verse: number; text: string }>;
    }>(context, `/api/bible/search?q=${encodeURIComponent(query)}`);
    if (context.isJson) {
      console.log(JSON.stringify(result));
    } else {
      console.log(`\n\x1b[1mVersículos encontrados para "${query}":\x1b[0m`);
      for (const verse of result.data.slice(0, 5)) {
        console.log(`  \x1b[33m${verse.bookName} ${verse.chapter}:${verse.verse}\x1b[0m - ${verse.text}`);
      }
      console.log();
    }
    return true;
  },
};

const LITURGY_SUBCOMMANDS: Record<string, CliCommandHandler> = {
  show: async context => {
    const result = await requestApi<{
      ok: boolean;
      data: { id: string; title: string; items: Array<{ id: string; type: string; title: string }> };
    }>(context, '/api/liturgy/current');
    if (context.isJson) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.log(`\n\x1b[1mRoteiro de Culto:\x1b[0m \x1b[36m${result.data.title}\x1b[0m (${result.data.id})`);
      result.data.items.forEach((item, index) => {
        console.log(`  ${index + 1}. [\x1b[33m${item.type}\x1b[0m] ${item.title} (ID: ${item.id})`);
      });
      console.log();
    }
    return true;
  },
  'quick-text': async context => {
    const text = context.positionals.slice(2).join(' ');
    if (!text) {
      exitWithCliError(context, 'INVALID_ARGUMENT', 'Uso: cordis liturgy quick-text "<texto de emergência>"');
    }
    const result = await requestApi<{ ok: boolean; message: string }>(context, '/api/liturgy/quick-text', {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
    if (context.isJson) {
      console.log(JSON.stringify(result));
    } else {
      console.log(`\x1b[32m✔\x1b[0m Texto de emergência projetado com sucesso: "${text}"`);
    }
    return true;
  },
  'add-note': async context => {
    const text = context.positionals.slice(2).join(' ');
    if (!text) {
      exitWithCliError(context, 'INVALID_ARGUMENT', 'Uso: cordis liturgy add-note "<texto da nota>"');
    }
    const result = await requestApi<{ ok: boolean; data?: { itemId?: string } }>(context, '/api/liturgy/quick-text', {
      method: 'POST',
      body: JSON.stringify({ text, addToLiturgy: true }),
    });
    if (context.isJson) {
      console.log(JSON.stringify(result));
    } else {
      console.log(`\x1b[32m✔\x1b[0m Nota adicionada ao roteiro e projetada: "${text}"`);
    }
    return true;
  },
  remove: async context => {
    const itemId = context.positionals[2];
    if (!itemId) {
      exitWithCliError(context, 'INVALID_ARGUMENT', 'Uso: cordis liturgy remove <itemId>');
    }
    const result = await requestApi<{ ok: boolean }>(context, `/api/liturgy/item/${encodeURIComponent(itemId)}`, {
      method: 'DELETE',
    });
    if (context.isJson) {
      console.log(JSON.stringify(result));
    } else {
      console.log(`\x1b[32m✔\x1b[0m Item "${itemId}" removido do roteiro.`);
    }
    return true;
  },
};

function createSubcommandDispatcher(subcommands: Record<string, CliCommandHandler>): CliCommandHandler {
  return async (context: CliContext) => {
    const handler = subcommands[context.secondary];
    return handler ? handler(context) : false;
  };
}

/**
 * Mapa de comandos CLI de conteúdo litúrgico (músicas, bíblia e liturgia).
 */
export const CONTENT_COMMANDS: Record<string, CliCommandHandler> = {
  song: createSubcommandDispatcher(SONG_SUBCOMMANDS),
  bible: createSubcommandDispatcher(BIBLE_SUBCOMMANDS),
  liturgy: createSubcommandDispatcher({ ...LITURGY_SUBCOMMANDS, ...LITURGY_BUILDER_SUBCOMMANDS }),
  pptx: handlePptxCommand,
};
