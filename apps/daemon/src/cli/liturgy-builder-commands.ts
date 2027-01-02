/**
 * @module cordis/daemon/cli/liturgy-builder-commands
 * @description Subcomandos Commander silenciosos para montagem completa do roteiro (`culto.json`) com validação Zod v4.
 */

import { readFileSync } from 'node:fs';
import type { Command } from 'commander';
import { LiturgyFileSchema } from '@slices/liturgy/contracts/liturgy-schema';
import { normalizeNoteLines } from '@slices/liturgy/contracts/note-slide-helpers';
import { exitWithCliError, parseStrictNonNegativeInt, requestApi, resolveCliContext } from './client';
import { addItemSilently, parseOptionalIndex, resolveBackgroundOption } from './liturgy-builder-helpers';

const TEXT_CATEGORIES = new Set<string>(['ANNOUNCEMENT', 'PASTORAL_NOTE', 'ALERT', 'FREE_TEXT']);

function registerLiturgyItemBuilders(liturgy: Command): void {
  liturgy
    .command('add-song <songId>')
    .description('Adiciona um louvor ao roteiro sem projetar ao vivo')
    .option('--bg <mediaId>', 'Fundo específico (mediaId, cor hex ou URL) para este item no roteiro')
    .option('--index <posicao>', 'Posição de inserção (0-based)')
    .action(async (songId: string, options: { bg?: string; index?: string }, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const insertIndex = parseOptionalIndex(context, options.index);
      const song = await requestApi<{ ok: boolean; data: { id: string; title: string; artist?: string } }>(
        context,
        `/api/songs/${encodeURIComponent(songId)}`,
      );
      const bgFields = await resolveBackgroundOption(context, options.bg);
      await addItemSilently(
        context,
        {
          id: crypto.randomUUID(),
          type: 'SONG',
          title: song.data.title,
          songId: song.data.id,
          artist: song.data.artist,
          ...bgFields,
        },
        song.data.title,
        insertIndex,
      );
    });

  liturgy
    .command('add-bible <referencia...>')
    .description('Valida e adiciona uma leitura bíblica ao roteiro')
    .option('--version <versao>', 'Tradução bíblica principal', 'ACF')
    .option('--dual <versao>', 'Segunda tradução para exibição dupla')
    .option('--index <posicao>', 'Posição de inserção (0-based)')
    .action(
      async (refParts: string[], options: { version: string; dual?: string; index?: string }, cmd: Command) => {
        const context = resolveCliContext(cmd);
        const insertIndex = parseOptionalIndex(context, options.index);
        const rawRef = refParts.join(' ').trim();
        const params = new URLSearchParams({ ref: rawRef, version: options.version });
        if (options.dual) params.set('dualVersion', options.dual);
        const lookup = await requestApi<{
          ok: boolean;
          data: { reference: string; version: string; dualVersion?: string };
        }>(context, `/api/bible/lookup?${params.toString()}`);

        await addItemSilently(
          context,
          {
            id: crypto.randomUUID(),
            type: 'BIBLE',
            title: lookup.data.reference,
            reference: lookup.data.reference,
            version: lookup.data.version,
            ...(lookup.data.dualVersion ? { dualVersion: lookup.data.dualVersion } : {}),
          },
          lookup.data.reference,
          insertIndex,
        );
      },
    );

  liturgy
    .command('add-media <mediaId>')
    .description('Adiciona uma imagem, vídeo ou áudio do catálogo ao roteiro')
    .option('--index <posicao>', 'Posição de inserção (0-based)')
    .action(async (mediaId: string, options: { index?: string }, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const insertIndex = parseOptionalIndex(context, options.index);
      const catalog = await requestApi<{
        ok: boolean;
        data: Array<{ id: string; name: string; type: 'IMAGE' | 'VIDEO' | 'AUDIO' }>;
      }>(context, '/api/media');
      const item = catalog.data.find(entry => entry.id === mediaId);
      if (!item) exitWithCliError(context, 'NOT_FOUND', `Mídia não encontrada: ${mediaId}`);
      await addItemSilently(
        context,
        {
          id: crypto.randomUUID(),
          type: 'MEDIA',
          title: item.name,
          mediaType: item.type,
          mediaSrc: `/api/media/stream/${encodeURIComponent(item.id)}`,
        },
        item.name,
        insertIndex,
      );
    });

  liturgy
    .command('add-pptx <deckId>')
    .description('Adiciona uma apresentação PPTX/PDF ao roteiro')
    .option('--index <posicao>', 'Posição de inserção (0-based)')
    .action(async (deckId: string, options: { index?: string }, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const insertIndex = parseOptionalIndex(context, options.index);
      const deck = await requestApi<{ ok: boolean; data: { id: string; title: string; slides: unknown[] } }>(
        context,
        `/api/pptx/${encodeURIComponent(deckId)}`,
      );
      await addItemSilently(
        context,
        {
          id: crypto.randomUUID(),
          type: 'PPTX',
          title: deck.data.title,
          fileSrc: deck.data.id,
          slidesCount: deck.data.slides.length,
        },
        deck.data.title,
        insertIndex,
      );
    });

  liturgy
    .command('add-text <titulo> <conteudo...>')
    .description('Adiciona um bloco de texto/aviso ao roteiro sem projetar ao vivo')
    .option('--category <categoria>', 'ANNOUNCEMENT, PASTORAL_NOTE, ALERT ou FREE_TEXT', 'ANNOUNCEMENT')
    .option('--index <posicao>', 'Posição de inserção (0-based)')
    .action(
      async (
        title: string,
        contentParts: string[],
        options: { category: string; index?: string },
        cmd: Command,
      ) => {
        const context = resolveCliContext(cmd);
        const insertIndex = parseOptionalIndex(context, options.index);
        const category = options.category.toUpperCase();
        if (!TEXT_CATEGORIES.has(category)) {
          exitWithCliError(
            context,
            'INVALID_ARGUMENT',
            'Categoria inválida. Use ANNOUNCEMENT, PASTORAL_NOTE, ALERT ou FREE_TEXT.',
          );
        }
        const content = normalizeNoteLines(contentParts.join(' '));
        await addItemSilently(
          context,
          {
            id: crypto.randomUUID(),
            type: 'TEXT',
            title,
            content,
            category: category as 'ANNOUNCEMENT' | 'PASTORAL_NOTE' | 'ALERT' | 'FREE_TEXT',
          },
          title,
          insertIndex,
        );
      },
    );

  liturgy
    .command('add-countdown <segundos>')
    .description('Adiciona uma contagem regressiva ao roteiro')
    .option('--title <titulo>', 'Título da contagem', 'Contagem Regressiva')
    .option('--index <posicao>', 'Posição de inserção (0-based)')
    .action(async (rawSeconds: string, options: { title: string; index?: string }, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const insertIndex = parseOptionalIndex(context, options.index);
      const seconds = parseStrictNonNegativeInt(rawSeconds);
      if (seconds === null || seconds <= 0) {
        exitWithCliError(context, 'INVALID_ARGUMENT', 'Informe uma duração inteira > 0 segundos.');
      }
      await addItemSilently(
        context,
        {
          id: crypto.randomUUID(),
          type: 'COUNTDOWN',
          title: options.title,
          targetDurationSeconds: seconds,
        },
        `${options.title} (${seconds}s)`,
        insertIndex,
      );
    });
}

/**
 * Registra os subcomandos silenciosos de montagem do roteiro no grupo `liturgy`.
 *
 * @param liturgy - Subcomando `liturgy` do Commander.
 */
export function registerLiturgyBuilderCommands(liturgy: Command): void {
  liturgy
    .command('set-title <titulo...>')
    .description('Atualiza o título do culto ativo')
    .action(async (titleParts: string[], _opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const title = titleParts.join(' ').trim();
      const result = await requestApi(context, '/api/liturgy/title', {
        method: 'POST',
        body: JSON.stringify({ title }),
      });
      console.log(context.isJson ? JSON.stringify(result) : `Título do culto atualizado: ${title}`);
    });

  liturgy
    .command('clear')
    .description('Remove todos os itens do roteiro preservando metadados do culto')
    .action(async (_opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const current = await requestApi<{ ok: boolean; data: unknown }>(context, '/api/liturgy/current');
      const parsed = LiturgyFileSchema.parse(current.data);
      const result = await requestApi(context, '/api/liturgy/save', {
        method: 'POST',
        body: JSON.stringify({ ...parsed, items: [] }),
      });
      console.log(context.isJson ? JSON.stringify(result) : 'Roteiro limpo com sucesso.');
    });

  registerLiturgyItemBuilders(liturgy);

  liturgy
    .command('reorder <idsCsv>')
    .description('Reordena os itens do roteiro (IDs separados por vírgula)')
    .action(async (rawIds: string, _opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      const itemIds = rawIds
        .split(',')
        .map(id => id.trim())
        .filter(Boolean);
      if (itemIds.length === 0) exitWithCliError(context, 'INVALID_ARGUMENT', 'Informe ao menos um ID.');
      const result = await requestApi(context, '/api/liturgy/reorder', {
        method: 'POST',
        body: JSON.stringify({ itemIds }),
      });
      console.log(context.isJson ? JSON.stringify(result) : `Roteiro reordenado (${itemIds.length} itens).`);
    });

  liturgy
    .command('save <arquivoJson>')
    .description('Valida e salva um arquivo culto.json completo')
    .action(async (filePath: string, _opts, cmd: Command) => {
      const context = resolveCliContext(cmd);
      let validated;
      try {
        validated = LiturgyFileSchema.parse(JSON.parse(readFileSync(filePath, 'utf-8')));
      } catch (error: unknown) {
        exitWithCliError(
          context,
          'INVALID_ARGUMENT',
          error instanceof Error ? error.message : 'Arquivo JSON de roteiro inválido.',
        );
      }
      const result = await requestApi(context, '/api/liturgy/save', {
        method: 'POST',
        body: JSON.stringify(validated),
      });
      console.log(context.isJson ? JSON.stringify(result) : `Roteiro salvo a partir de ${filePath}`);
    });
}
