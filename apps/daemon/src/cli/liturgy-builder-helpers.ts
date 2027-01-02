/**
 * @module cordis/daemon/cli/liturgy-builder-helpers
 * @description Helpers de validação Zod, resolução de `--bg` e envio silencioso para `/api/liturgy/item`.
 */

import { HItemSchema, type HItem } from '@slices/hitems';
import type { CliContext } from './client';
import { exitWithCliError, parseStrictNonNegativeInt, requestApi } from './client';

/**
 * Converte `--index` em inteiro não-negativo ou encerra com `INVALID_ARGUMENT`.
 *
 * @param context - Contexto de execução da CLI.
 * @param rawIndex - Valor textual opcional da flag `--index`.
 * @returns Índice validado ou `undefined` quando omitido.
 */
export function parseOptionalIndex(context: CliContext, rawIndex: string | undefined): number | undefined {
  if (rawIndex === undefined) return undefined;
  const parsed = parseStrictNonNegativeInt(rawIndex);
  if (parsed === null) {
    exitWithCliError(context, 'INVALID_ARGUMENT', 'Informe um --index inteiro >= 0.');
  }
  return parsed;
}

/**
 * Valida o item com `HItemSchema` e envia ao roteiro sem projetar ao vivo.
 *
 * @param context - Contexto de execução da CLI.
 * @param rawItem - Payload do item litúrgico a inserir.
 * @param label - Nome legível para feedback em modo texto.
 * @param insertIndex - Posição opcional de inserção (0-based).
 */
export async function addItemSilently(
  context: CliContext,
  rawItem: HItem,
  label: string,
  insertIndex?: number,
): Promise<void> {
  const item = HItemSchema.parse(rawItem);
  const body = insertIndex === undefined ? { item } : { item, insertIndex };
  const result = await requestApi<{ ok: boolean; data: { items?: unknown[] } }>(context, '/api/liturgy/item', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  if (context.isJson) {
    console.log(JSON.stringify({ ...result, addedItem: item }));
  } else {
    console.log(`Item adicionado ao roteiro: ${label} (ID: ${item.id})`);
  }
}

/**
 * Resolve a flag `--bg` de um louvor aceitando `mediaId`, cor hexadecimal (`#...`) ou URL de mídia.
 *
 * @param context - Contexto de execução da CLI.
 * @param bgArg - Valor bruto informado em `--bg`.
 * @returns Campos `backgroundOverride` e `backgroundOverrideType` para `HItemSong`.
 */
export async function resolveBackgroundOption(
  context: CliContext,
  bgArg: string | undefined,
): Promise<{ backgroundOverride?: string; backgroundOverrideType?: 'color' | 'image' | 'video' }> {
  if (!bgArg) return {};
  const trimmed = bgArg.trim();
  if (!trimmed) return {};
  if (trimmed.startsWith('#')) {
    return { backgroundOverride: trimmed, backgroundOverrideType: 'color' };
  }
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('/api/media/stream/')) {
    return { backgroundOverride: trimmed };
  }

  const catalog = await requestApi<{
    ok: boolean;
    data: Array<{ id: string; type: 'IMAGE' | 'VIDEO' | 'AUDIO' }>;
  }>(context, '/api/media');
  const match = catalog.data.find(entry => entry.id === trimmed);
  if (!match) {
    exitWithCliError(context, 'NOT_FOUND', `Fundo de mídia não encontrado: ${trimmed}`);
  }
  if (match.type === 'AUDIO') {
    exitWithCliError(context, 'INVALID_ARGUMENT', `A mídia "${trimmed}" é de áudio e não pode ser usada como fundo.`);
  }
  return {
    backgroundOverride: `/api/media/stream/${encodeURIComponent(match.id)}`,
    backgroundOverrideType: match.type === 'VIDEO' ? 'video' : 'image',
  };
}
