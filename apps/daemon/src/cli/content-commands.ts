/**
 * @module cordis/daemon/cli/content-commands
 * @description Registro Commander de comandos CLI para músicas (`song`), bíblia (`bible`) e liturgia (`liturgy`).
 */

import type { Command } from 'commander';
import { dispatchFsm, exitWithCliError, parseStrictNonNegativeInt, requestApi, resolveCliContext } from './client';
import { registerLiturgyBuilderCommands } from './liturgy-builder-commands';
import { registerPptxCommands } from './pptx-commands';

function registerSongCommands(program: Command): void {
  const song = program.command('song').description('Busca e projeção de músicas do acervo offline');

  song
    .command('search <termo...>')
    .description('Busca músicas no banco offline FTS5')
    .action(async (termParts: string[], _opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const query = termParts.join(' ');
      const result = await requestApi<{ ok: boolean; data: Array<{ id: string; title: string; artist: string }> }>(
        context,
        `/api/songs?q=${encodeURIComponent(query)}`,
      );
      if (context.isJson) {
        console.log(JSON.stringify(result));
        return;
      }
      console.log(`\n\x1b[1mHinos encontrados para "${query}":\x1b[0m`);
      for (const item of result.data) {
        console.log(`  [\x1b[33m${item.id}\x1b[0m] \x1b[1m${item.title}\x1b[0m - ${item.artist}`);
      }
      console.log();
    });

  song
    .command('play <songId> [slideIndex]')
    .description('Projeta uma música pelo ID no slide indicado')
    .action(async (songId: string, rawSlideIdx: string | undefined, _opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const parsedSlideIdx = rawSlideIdx === undefined ? 0 : parseStrictNonNegativeInt(rawSlideIdx);
      if (parsedSlideIdx === null) {
        exitWithCliError(context, 'INVALID_ARGUMENT', 'Informe um slideIndex inteiro >= 0. Ex: cordis song play id 0');
      }

      const songData = await requestApi<{
        ok: boolean;
        data: { id: string; title: string; sections: Array<{ lines: string[] }> };
      }>(context, `/api/songs/${encodeURIComponent(songId)}`);

      const slides = songData.data.sections.map((section, index) => ({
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
    });
}

function registerBibleCommands(program: Command): void {
  const bible = program.command('bible').description('Consulta bíblica e traduções instaladas');

  bible
    .command('quick <referencia...>')
    .description('Busca rápida por referência (ex.: "1 Samuel 7:3-12" ou "jo 3 16")')
    .option('--version <versao>', 'Tradução bíblica principal', 'ACF')
    .option('--dual <versao>', 'Segunda tradução para projeção dupla')
    .action(async (refParts: string[], options: { version: string; dual?: string }, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const reference = refParts.join(' ');
      const params = new URLSearchParams({ ref: reference, version: options.version });
      if (options.dual) params.set('dualVersion', options.dual);
      const result = await requestApi<{
        ok: boolean;
        data: { reference: string; verses: Array<{ verse: number; text: string }> };
      }>(context, `/api/bible/lookup?${params.toString()}`);
      if (context.isJson) {
        console.log(JSON.stringify(result));
        return;
      }
      console.log(`\n\x1b[1m\x1b[36m${result.data.reference}\x1b[0m`);
      for (const verseItem of result.data.verses) {
        console.log(`${verseItem.verse}. "${verseItem.text}"`);
      }
      console.log();
    });

  bible
    .command('search <termo...>')
    .description('Busca textual no acervo bíblico')
    .option('--version <versao>', 'Tradução bíblica', 'ACF')
    .action(async (termParts: string[], options: { version: string }, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const query = termParts.join(' ');
      const params = new URLSearchParams({ q: query, version: options.version });
      const result = await requestApi<{
        ok: boolean;
        data: Array<{ bookName: string; chapter: number; verse: number; text: string }>;
      }>(context, `/api/bible/search?${params.toString()}`);
      if (context.isJson) {
        console.log(JSON.stringify(result));
        return;
      }
      console.log(`\n\x1b[1mVersículos encontrados para "${query}":\x1b[0m`);
      for (const verse of result.data.slice(0, 5)) {
        console.log(`  \x1b[33m${verse.bookName} ${verse.chapter}:${verse.verse}\x1b[0m - ${verse.text}`);
      }
      console.log();
    });

  bible
    .command('versions')
    .description('Lista as traduções bíblicas instaladas')
    .action(async (_opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const result = await requestApi<{
        ok: boolean;
        data: Array<{ id: string; name: string; language?: string }>;
      }>(context, '/api/bible/versions');
      if (context.isJson) {
        console.log(JSON.stringify(result));
        return;
      }
      console.log('\n\x1b[1mTraduções bíblicas instaladas:\x1b[0m');
      for (const version of result.data) {
        console.log(`  [\x1b[33m${version.id}\x1b[0m] ${version.name}`);
      }
      console.log();
    });
}

function registerLiturgyCoreCommands(liturgy: Command): void {
  liturgy
    .command('show')
    .description('Exibe o roteiro do culto ativo (culto.json)')
    .action(async (_opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const result = await requestApi<{
        ok: boolean;
        data: { id: string; title: string; items: Array<{ id: string; type: string; title: string }> };
      }>(context, '/api/liturgy/current');
      if (context.isJson) {
        console.log(JSON.stringify(result, null, 2));
        return;
      }
      console.log(`\n\x1b[1mRoteiro de Culto:\x1b[0m \x1b[36m${result.data.title}\x1b[0m (${result.data.id})`);
      result.data.items.forEach((item, index) => {
        console.log(`  ${index + 1}. [\x1b[33m${item.type}\x1b[0m] ${item.title} (ID: ${item.id})`);
      });
      console.log();
    });

  liturgy
    .command('quick-text <texto...>')
    .description('Projeta texto livre de emergência imediatamente')
    .action(async (textParts: string[], _opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const text = textParts.join(' ');
      const result = await requestApi<{ ok: boolean }>(context, '/api/liturgy/quick-text', {
        method: 'POST',
        body: JSON.stringify({ text }),
      });
      if (context.isJson) {
        console.log(JSON.stringify(result));
      } else {
        console.log(`\x1b[32m✔\x1b[0m Texto de emergência projetado com sucesso: "${text}"`);
      }
    });

  liturgy
    .command('add-note <texto...>')
    .description('Adiciona nota ao roteiro e projeta imediatamente')
    .action(async (textParts: string[], _opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const text = textParts.join(' ');
      const result = await requestApi<{ ok: boolean; data?: { itemId?: string } }>(context, '/api/liturgy/quick-text', {
        method: 'POST',
        body: JSON.stringify({ text, addToLiturgy: true }),
      });
      if (context.isJson) {
        console.log(JSON.stringify(result));
      } else {
        console.log(`\x1b[32m✔\x1b[0m Nota adicionada ao roteiro e projetada: "${text}"`);
      }
    });

  liturgy
    .command('remove <itemId>')
    .description('Remove um item do roteiro pelo ID')
    .action(async (itemId: string, _opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const result = await requestApi<{ ok: boolean }>(context, `/api/liturgy/item/${encodeURIComponent(itemId)}`, {
        method: 'DELETE',
      });
      if (context.isJson) {
        console.log(JSON.stringify(result));
      } else {
        console.log(`\x1b[32m✔\x1b[0m Item "${itemId}" removido do roteiro.`);
      }
    });
}

/**
 * Registra os comandos de domínio litúrgico (`song`, `bible`, `liturgy` e `pptx`).
 *
 * @param program - Instância raiz do Commander.
 */
export function registerContentCommands(program: Command): void {
  registerSongCommands(program);
  registerBibleCommands(program);
  const liturgy = program.command('liturgy').description('Inspeção, projeção rápida e montagem do roteiro de culto');
  registerLiturgyCoreCommands(liturgy);
  registerLiturgyBuilderCommands(liturgy);
  registerPptxCommands(program);
}
