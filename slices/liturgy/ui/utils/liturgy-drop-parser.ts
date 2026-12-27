/**
 * @module slices/liturgy/ui/utils/liturgy-drop-parser
 * @description Utilitários para converter payloads de Drag & Drop (`DataTransfer`) em itens litúrgicos tipados.
 */

import type { LiturgyItem } from '../../contracts/liturgy-schema';

function buildSongItem(parsed: Record<string, unknown>, itemId: string): LiturgyItem | null {
  if (typeof parsed.songId !== 'string') return null;
  return {
    id: itemId,
    type: 'SONG',
    title: String(parsed.title || 'Louvor'),
    songId: parsed.songId,
    artist: typeof parsed.artist === 'string' ? parsed.artist : undefined,
  };
}

function buildBibleItem(parsed: Record<string, unknown>, itemId: string): LiturgyItem | null {
  if (typeof parsed.reference !== 'string') return null;
  const dualVersion =
    typeof parsed.dualVersion === 'string' && parsed.dualVersion.trim() ? parsed.dualVersion.trim() : undefined;
  return {
    id: itemId,
    type: 'BIBLE',
    title: String(parsed.title || `Leitura: ${parsed.reference}`),
    reference: parsed.reference,
    version: typeof parsed.version === 'string' ? parsed.version : 'ACF',
    dualVersion,
  };
}

function buildMediaItem(parsed: Record<string, unknown>, itemId: string): LiturgyItem | null {
  if (typeof parsed.mediaSrc !== 'string') return null;
  const resolvedMediaType = parsed.mediaType === 'VIDEO' ? 'VIDEO' : parsed.mediaType === 'AUDIO' ? 'AUDIO' : 'IMAGE';
  return {
    id: itemId,
    type: 'MEDIA',
    title: String(parsed.title || 'Mídia'),
    mediaSrc: parsed.mediaSrc,
    mediaType: resolvedMediaType,
  };
}

function buildPptxItem(parsed: Record<string, unknown>, itemId: string): LiturgyItem | null {
  if (typeof parsed.fileSrc !== 'string') return null;
  return {
    id: itemId,
    type: 'PPTX',
    title: String(parsed.title || 'Apresentação'),
    fileSrc: parsed.fileSrc,
    slidesCount: typeof parsed.slidesCount === 'number' ? parsed.slidesCount : undefined,
  };
}

const ITEM_BUILDERS = new Map<string, (parsed: Record<string, unknown>, itemId: string) => LiturgyItem | null>([
  ['SONG', buildSongItem],
  ['BIBLE', buildBibleItem],
  ['MEDIA', buildMediaItem],
  ['PPTX', buildPptxItem],
]);

/**
 * Converte um payload serializado em item tipado de liturgia preservando categorias de áudio, vídeo e imagem.
 *
 * @param parsed - Dicionário JSON extraído de DataTransfer.
 * @param uniqueSuffix - Sufixo exclusivo para evitar colisão de IDs em inserções em lote.
 * @returns Item litúrgico validado ou null caso o payload seja desconhecido.
 */
function buildLiturgyItemFromRecord(parsed: Record<string, unknown>, uniqueSuffix: string): LiturgyItem | null {
  const itemType = typeof parsed.type === 'string' ? parsed.type : '';
  const builder = ITEM_BUILDERS.get(itemType);
  if (!builder) return null;
  const itemId = `item-${itemType.toLowerCase()}-${uniqueSuffix}`;
  return builder(parsed, itemId);
}

/**
 * Faz o parsing de uma lista serializada (`application/cordis-items`) em itens litúrgicos válidos.
 *
 * @param batchPayload - String JSON contendo lista de itens arrastados.
 * @returns Lista de itens litúrgicos válidos extraídos do payload.
 */
export function parseDroppedBatch(batchPayload: string): LiturgyItem[] {
  try {
    const parsedList = JSON.parse(batchPayload) as unknown;
    if (!Array.isArray(parsedList)) return [];
    const timestamp = Date.now();
    return parsedList
      .map((entry, idx) =>
        entry && typeof entry === 'object'
          ? buildLiturgyItemFromRecord(entry as Record<string, unknown>, `${timestamp}-${idx}`)
          : null,
      )
      .filter((entry): entry is LiturgyItem => entry !== null);
  } catch {
    return [];
  }
}

/**
 * Faz o parsing de um único item serializado (`application/cordis-item`).
 *
 * @param rawPayload - String JSON do item arrastado.
 * @returns Item litúrgico validado ou null.
 */
export function parseDroppedCordisItem(rawPayload: string): LiturgyItem | null {
  try {
    const parsed = JSON.parse(rawPayload) as Record<string, unknown>;
    return buildLiturgyItemFromRecord(parsed, String(Date.now()));
  } catch {
    return null;
  }
}

/**
 * Extrai o índice numérico do item de origem a partir do sinal ou do payload de texto de `DataTransfer`.
 *
 * @param draggedValue - Valor de índice mantido em sinal na UI.
 * @param dataTransfer - Objeto de transferência de dados do navegador.
 * @returns Índice válido de origem ou null.
 */
export function parseSourceDragIndex(draggedValue: number | null, dataTransfer: DataTransfer): number | null {
  if (draggedValue !== null) return draggedValue;
  const raw = dataTransfer.getData('text/plain');
  if (!raw) return null;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}
