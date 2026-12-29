/**
 * @module cordis/daemon/cli/liturgy-builder-commands
 * @description Subcomandos silenciosos do CLI para montagem completa de roteiro (`culto.json`) por agentes de IA.
 */

import { readFileSync } from 'node:fs';
import type { CliCommandHandler, CliContext } from './client';
import { exitWithCliError, requestApi } from './client';

function readFlag(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  return idx >= 0 ? args[idx + 1] : undefined;
}

async function addItemSilently(context: CliContext, item: Record<string, unknown>, label: string): Promise<void> {
  const result = await requestApi<{ ok: boolean; data: { items?: unknown[] } }>(context, '/api/liturgy/item', {
    method: 'POST',
    body: JSON.stringify({ item }),
  });
  if (context.isJson) {
    console.log(JSON.stringify(result));
  } else {
    console.log(`Item adicionado ao roteiro: ${label}`);
  }
}

export const LITURGY_BUILDER_SUBCOMMANDS: Record<string, CliCommandHandler> = {
  'set-title': async context => {
    const title = context.positionals.slice(2).join(' ').trim();
    if (!title) exitWithCliError(context, 'INVALID_ARGUMENT', 'Uso: cordis liturgy set-title <título>');
    const result = await requestApi(context, '/api/liturgy/title', {
      method: 'POST',
      body: JSON.stringify({ title }),
    });
    console.log(context.isJson ? JSON.stringify(result) : `Título do culto atualizado: ${title}`);
    return true;
  },
  clear: async context => {
    const current = await requestApi<{ ok: boolean; data: { title: string; date?: string } }>(context, '/api/liturgy');
    const result = await requestApi(context, '/api/liturgy/save', {
      method: 'POST',
      body: JSON.stringify({ version: 1, title: current.data.title || 'Culto', date: current.data.date, items: [] }),
    });
    console.log(context.isJson ? JSON.stringify(result) : 'Roteiro limpo com sucesso.');
    return true;
  },
  'add-song': async context => {
    const songId = context.positionals[2];
    if (!songId) exitWithCliError(context, 'INVALID_ARGUMENT', 'Uso: cordis liturgy add-song <songId>');
    const song = await requestApi<{ ok: boolean; data: { id: string; title: string; artist?: string } }>(
      context,
      `/api/songs/${encodeURIComponent(songId)}`,
    );
    await addItemSilently(
      context,
      { id: crypto.randomUUID(), type: 'SONG', title: song.data.title, songId: song.data.id, artist: song.data.artist },
      song.data.title,
    );
    return true;
  },
  'add-bible': async context => {
    const args = context.positionals.slice(2);
    const version = readFlag(args, '--version') ?? 'ACF';
    const dualVersion = readFlag(args, '--dual');
    const reference = args
      .filter(token => !token.startsWith('--') && token !== version && token !== dualVersion)
      .join(' ')
      .trim();
    if (!reference)
      exitWithCliError(
        context,
        'INVALID_ARGUMENT',
        'Uso: cordis liturgy add-bible <referência> [--version ACF] [--dual NVI]',
      );
    await addItemSilently(
      context,
      {
        id: crypto.randomUUID(),
        type: 'BIBLE',
        title: reference,
        reference,
        version,
        ...(dualVersion ? { dualVersion } : {}),
      },
      reference,
    );
    return true;
  },
  'add-media': async context => {
    const mediaId = context.positionals[2];
    if (!mediaId) exitWithCliError(context, 'INVALID_ARGUMENT', 'Uso: cordis liturgy add-media <mediaId>');
    const catalog = await requestApi<{
      ok: boolean;
      data: { items: Array<{ id: string; name: string; type: 'IMAGE' | 'VIDEO' | 'AUDIO' }> };
    }>(context, '/api/media');
    const item = catalog.data.items.find(entry => entry.id === mediaId);
    if (!item) exitWithCliError(context, 'NOT_FOUND', `Mídia não encontrada: ${mediaId}`);
    await addItemSilently(
      context,
      {
        id: crypto.randomUUID(),
        type: 'MEDIA',
        title: item.name,
        mediaType: item.type,
        mediaSrc: `/api/media/stream/${item.id}`,
      },
      item.name,
    );
    return true;
  },
  'add-pptx': async context => {
    const deckId = context.positionals[2];
    if (!deckId) exitWithCliError(context, 'INVALID_ARGUMENT', 'Uso: cordis liturgy add-pptx <deckId>');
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
        slideCount: deck.data.slides.length,
      },
      deck.data.title,
    );
    return true;
  },
  'add-text': async context => {
    const title = context.positionals[2];
    const text = context.positionals.slice(3).join(' ').trim();
    if (!title || !text)
      exitWithCliError(context, 'INVALID_ARGUMENT', 'Uso: cordis liturgy add-text <título> <conteúdo>');
    await addItemSilently(
      context,
      {
        id: crypto.randomUUID(),
        type: 'TEXT',
        title,
        lines: text
          .split(/\n{2,}/)
          .map(block => block.trim())
          .filter(Boolean),
      },
      title,
    );
    return true;
  },
  'add-countdown': async context => {
    const rawSeconds = Number.parseInt(context.positionals[2] ?? '', 10);
    if (!Number.isFinite(rawSeconds) || rawSeconds <= 0) {
      exitWithCliError(context, 'INVALID_ARGUMENT', 'Uso: cordis liturgy add-countdown <segundos> [--title "..."]');
    }
    const title = readFlag(context.positionals.slice(3), '--title') ?? 'Contagem Regressiva';
    await addItemSilently(
      context,
      { id: crypto.randomUUID(), type: 'COUNTDOWN', title, durationSeconds: rawSeconds },
      `${title} (${rawSeconds}s)`,
    );
    return true;
  },
  reorder: async context => {
    const rawIds = context.positionals[2] ?? '';
    const itemIds = rawIds
      .split(',')
      .map(id => id.trim())
      .filter(Boolean);
    if (itemIds.length === 0)
      exitWithCliError(context, 'INVALID_ARGUMENT', 'Uso: cordis liturgy reorder <id1,id2,...>');
    const result = await requestApi(context, '/api/liturgy/reorder', {
      method: 'POST',
      body: JSON.stringify({ itemIds }),
    });
    console.log(context.isJson ? JSON.stringify(result) : `Roteiro reordenado (${itemIds.length} itens).`);
    return true;
  },
  save: async context => {
    const filePath = context.positionals[2];
    if (!filePath) exitWithCliError(context, 'INVALID_ARGUMENT', 'Uso: cordis liturgy save <arquivo.json>');
    const payload = readFileSync(filePath, 'utf-8');
    const result = await requestApi(context, '/api/liturgy/save', { method: 'POST', body: payload });
    console.log(context.isJson ? JSON.stringify(result) : `Roteiro salvo a partir de ${filePath}`);
    return true;
  },
};

const PPTX_LIST_ACTION = 'list' as const;

export const handlePptxCommand: CliCommandHandler = async context => {
  if (context.secondary !== PPTX_LIST_ACTION) {
    exitWithCliError(context, 'INVALID_ARGUMENT', 'Uso: cordis pptx list [--folder <pasta>]');
  }
  const folder = readFlag(context.positionals.slice(2), '--folder');
  const result = await requestApi<{
    ok: boolean;
    data: Array<{ id: string; title: string; format: string; folder?: string }>;
  }>(context, '/api/pptx');
  const filtered = folder ? result.data.filter(deck => deck.folder === folder) : result.data;
  if (context.isJson) {
    console.log(JSON.stringify({ ok: true, data: filtered }));
    return true;
  }
  for (const deck of filtered) {
    console.log(`  [${deck.id}] ${deck.title} (${deck.format})${deck.folder ? ` — ${deck.folder}` : ''}`);
  }
  return true;
};
