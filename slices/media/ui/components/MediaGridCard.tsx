/**
 * @module slices/media/ui/components/MediaGridCard
 * @description Card individual de mídia (imagem, vídeo ou áudio) com miniatura lazy, drag-and-drop e ações rápidas.
 */

import { useSignal } from '@preact/signals-react';
import { Film, Image, Music } from '@ui/components/ui/icons';
import { FrozenIndicatorIcon } from '@slices/navigation/ui/components/FrozenIndicatorIcon';
import { isFrozenMediaItem, useFrozenSnapshot } from '@slices/navigation/ui/store/frozen-snapshot-store';
import { Card } from '@ui/components/ui/card';
import { Surface } from '@ui/components/ui/surface';
import type { MediaItem } from '../../contracts/media-contracts';
import { preloadMediaImage } from '../services/media-aspect-cache';
import { getMediaThumbUrl } from '../services/media-urls';
import { useVideoThumbnailFallback } from '../hooks/useVideoThumbnailFallback';
import { useMediaGridContext } from '../context/MediaGridContext';
import { isMediaItemActive, handleMediaCardDragStart, splitDisplayFileName } from './media-grid-card-helpers';

/** Propriedades de um card de mídia na grade virtualizada. */
interface MediaGridCardProps {
  item: MediaItem;
}

function MediaThumb({ item }: { item: MediaItem }) {
  const hasError = useSignal(false);
  const isLoaded = useSignal(false);
  const thumbUrl = getMediaThumbUrl(item.id);
  const fallbackThumbUrl = useVideoThumbnailFallback(item.id, item.type === 'VIDEO', hasError.value);

  if (item.type === 'IMAGE' || (item.type === 'VIDEO' && !hasError.value)) {
    return (
      <img
        src={thumbUrl}
        alt={item.name}
        draggable={false}
        loading="lazy"
        decoding="async"
        data-loaded={isLoaded.value ? 'true' : 'false'}
        onLoad={() => {
          isLoaded.value = true;
        }}
        onError={() => {
          hasError.value = true;
        }}
        className="h-full w-full object-cover opacity-0 transition-opacity duration-150 data-[loaded=true]:opacity-100"
      />
    );
  }

  if (item.type === 'VIDEO' && fallbackThumbUrl) {
    return (
      <img
        src={fallbackThumbUrl}
        alt={item.name}
        draggable={false}
        data-loaded={isLoaded.value ? 'true' : 'false'}
        onLoad={() => {
          isLoaded.value = true;
        }}
        className="h-full w-full object-cover opacity-0 transition-opacity duration-150 data-[loaded=true]:opacity-100"
      />
    );
  }

  if (item.type === 'VIDEO') {
    return <Film className="h-5 w-5 text-muted-foreground" />;
  }

  return <Music className="h-5 w-5 text-muted-foreground" />;
}

function MediaCardTypeIcon({ type }: { type: MediaItem['type'] }) {
  if (type === 'VIDEO') return <Film className="h-3 w-3 text-foreground" />;
  if (type === 'AUDIO') return <Music className="h-3 w-3 text-foreground" />;
  return <Image className="h-3 w-3 text-foreground" />;
}

/**
 * Renderiza um card interativo e arrastável para um item de imagem, vídeo ou áudio.
 */
export function MediaGridCard({ item }: MediaGridCardProps) {
  const { cardActions, selection, filteredMedia, activeBackground, currentAudioTrackId } = useMediaGridContext();
  const { onItemClick, onApplyBackground, onProjectMedia, onDragMediaItem, onOpenCardContextMenu } = cardActions;
  const { selectedIds, isMarqueeActive, isSelected } = selection;

  const isCardSelected = isSelected(item.id);
  const isCurrentlyActive = isMediaItemActive(item, currentAudioTrackId, activeBackground);
  const frozenSnapshot = useFrozenSnapshot();
  const isFrozenCard = isFrozenMediaItem(frozenSnapshot, item.id);
  const cardVariant = isCurrentlyActive ? 'positive' : isCardSelected ? 'selected' : 'default';
  const { stem, extension } = splitDisplayFileName(item.name, item.path);

  return (
    <Card
      role="group"
      data-selectable-id={item.id}
      data-live={isCurrentlyActive ? 'true' : undefined}
      variant={cardVariant}
      padding="none"
      interactive
      draggable
      onDragStart={event =>
        handleMediaCardDragStart(event, item, isCardSelected, selectedIds, filteredMedia, onDragMediaItem)
      }
      onClick={event => {
        if (isMarqueeActive) return;
        const { handledAsMultiSelect } = onItemClick(item.id, event);
        if (handledAsMultiSelect) return;
        if (item.type === 'AUDIO') {
          onApplyBackground(item);
        }
      }}
      onDoubleClick={() => onProjectMedia?.(item)}
      onContextMenu={event => {
        event.preventDefault();
        event.stopPropagation();
        if (item.type === 'IMAGE') {
          preloadMediaImage(item.id);
        }
        onOpenCardContextMenu(item, event.clientX, event.clientY, isCardSelected && selectedIds.size > 1);
      }}
      className="group relative flex flex-col overflow-hidden"
    >
      <Surface
        tone="canvas"
        overflow="hidden"
        data-media-thumb={item.id}
        className="relative flex h-20 w-full items-center justify-center"
      >
        <MediaThumb item={item} />

        <Surface
          tone="canvas-subtle"
          radius="md"
          padding="xs"
          className="pointer-events-none absolute top-1 left-1 z-10 flex items-center justify-center"
          aria-hidden="true"
        >
          <MediaCardTypeIcon type={item.type} />
        </Surface>

        {isFrozenCard && (
          <Surface
            tone="canvas-subtle"
            radius="md"
            padding="xs"
            className="pointer-events-none absolute top-1 right-1 z-10 flex items-center justify-center"
          >
            <FrozenIndicatorIcon className="h-3 w-3" />
          </Surface>
        )}

        <Surface
          tone="glass-card"
          padding="px-xs"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex h-6 items-center"
        >
          <span className="flex min-w-0 items-baseline">
            <span className="min-w-0 truncate text-caption font-medium leading-none text-foreground-strong">
              {stem}
            </span>
            {extension && (
              <span className="shrink-0 text-2xs font-medium leading-none text-muted-foreground">{extension}</span>
            )}
          </span>
        </Surface>
      </Surface>
    </Card>
  );
}
