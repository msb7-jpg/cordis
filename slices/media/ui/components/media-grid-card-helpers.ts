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
