/**
 * @module slices/media/ui/components/media-grid-card-helpers
 * @description Funções utilitárias e de apoio para o card individual de mídia.
 */

import type { DragEvent } from 'react';
import type { BackgroundLayer } from '@cordis/core';
import type { MediaItem } from '../../contracts/media-contracts';
import { getMediaStreamUrl } from '../services/media-urls';

/**
 * Determina se um item de mídia está ativo na saída ou no player de áudio.
 *
 * @param item - Item de mídia a ser verificado.
 * @param currentAudioTrackId - Identificador da faixa de áudio em reprodução.
 * @param activeBackground - Camada de fundo ativa na tela.
 * @returns Verdadeiro se o item estiver ativo atualmente.
 */
export function isMediaItemActive(
  item: MediaItem,
  currentAudioTrackId: string | null,
  activeBackground?: BackgroundLayer,
): boolean {
  if (item.type === 'AUDIO' && currentAudioTrackId === item.id) {
    return true;
  }
  if (!activeBackground?.source) {
    return false;
  }
  const relativeStreamUrl = `/api/media/stream/${encodeURIComponent(item.id)}`;
  const resolvedStreamUrl = getMediaStreamUrl(item.id);
  return (
    activeBackground.source === item.path ||
    activeBackground.source === relativeStreamUrl ||
    activeBackground.source === resolvedStreamUrl
  );
}

/**
 * Configura os dados de transferência ao arrastar cards de mídia.
 *
 * @param event - Evento de arrasto do navegador.
 * @param item - Item de mídia base do card.
 * @param isCardSelected - Indica se o card está selecionado.
 * @param selectedIds - Conjunto de IDs selecionados.
 * @param filteredMedia - Lista de mídias filtradas.
 * @param onDragMediaItem - Callback adicional de arrasto.
 */
export function handleMediaCardDragStart(
  event: DragEvent,
  item: MediaItem,
  isCardSelected: boolean,
  selectedIds: Set<string>,
  filteredMedia: MediaItem[],
  onDragMediaItem?: (event: DragEvent, item: MediaItem) => void,
): void {
  const dragItems =
    isCardSelected && selectedIds.size > 1 ? filteredMedia.filter(entry => selectedIds.has(entry.id)) : [item];
  const streamUrl = `/api/media/stream/${encodeURIComponent(item.id)}`;
  event.dataTransfer.effectAllowed = 'copyMove';
  event.dataTransfer.setData(
    'application/cordis-items',
    JSON.stringify(
      dragItems.map(entry => ({
        type: 'MEDIA',
        title: entry.name,
        mediaSrc: `/api/media/stream/${encodeURIComponent(entry.id)}`,
        mediaType: entry.type,
      })),
    ),
  );
  event.dataTransfer.setData(
    'application/cordis-item',
    JSON.stringify({
      type: 'MEDIA',
      title: item.name,
      mediaSrc: streamUrl,
      mediaType: item.type,
    }),
  );
  event.dataTransfer.setData(
    'application/cordis-move-ids',
    JSON.stringify({ kind: 'MEDIA', ids: dragItems.map(entry => entry.id) }),
  );
  onDragMediaItem?.(event, item);
}

/**
 * Separa o nome exibido de um arquivo e sua extensão (ex.: `.jpg`, `.mp4`, `.mp3`, `.pptx`) sem duplicá-la.
 *
 * @param displayName - Nome ou título exibido ao operador.
 * @param sourcePath - Caminho ou nome original do arquivo.
 * @param fallbackExtension - Extensão opcional sem ponto caso o caminho não traga uma.
 * @returns Objeto com `stem` (nome sem extensão duplicada) e `extension` (com ponto em minúsculas, ou `''`).
 */
export function splitDisplayFileName(
  displayName: string,
  sourcePath?: string,
  fallbackExtension?: string,
): { stem: string; extension: string } {
  const pathMatch = sourcePath?.match(/\.([a-z0-9]{1,8})$/i);
  const rawExt = pathMatch?.[1] ?? fallbackExtension ?? '';
  const extension = rawExt ? `.${rawExt.toLowerCase()}` : '';
  if (extension && displayName.toLowerCase().endsWith(extension)) {
    return { stem: displayName.slice(0, -extension.length), extension };
  }
  return { stem: displayName, extension };
}

const INTERNAL_CORDIS_DRAG_TYPES = [
  'application/cordis-move-ids',
  'application/cordis-item',
  'application/cordis-items',
] as const;

/**
 * Indica se um evento de drag-and-drop originou de um card interno do Cordis (e não de arquivos do SO).
 *
 * @param dataTransfer - Objeto `DataTransfer` do evento de arrasto.
 * @returns Verdadeiro quando o payload contém um tipo MIME interno do Cordis.
 */
export function isInternalCordisDrag(dataTransfer: DataTransfer): boolean {
  return INTERNAL_CORDIS_DRAG_TYPES.some(mimeType => dataTransfer.types.includes(mimeType));
}
