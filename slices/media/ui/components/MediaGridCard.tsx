/**
 * @module slices/media/ui/components/MediaGridCard
 * @description Card individual de mídia (imagem, vídeo ou áudio) com miniatura lazy, drag-and-drop e ações rápidas.
 */

import { useSignal } from '@preact/signals-react';
import { Film, Image, Music, Trash2, Eye } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { Surface } from '@ui/components/ui/surface';
import type { MediaItem } from '../../contracts/media-contracts';
import { getMediaThumbUrl } from '../services/media-urls';
import { useVideoThumbnailFallback } from '../hooks/useVideoThumbnailFallback';
import { useMediaGridContext } from '../context/MediaGridContext';
import { isMediaItemActive, handleMediaCardDragStart } from './media-grid-card-helpers';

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
  const {
    onItemClick,
    onApplyBackground,
    onProjectMedia,
    onDragMediaItem,
    onPreviewItem,
    onDeleteMedia,
    onOpenCardContextMenu,
  } = cardActions;
  const { selectedIds, isMarqueeActive, isSelected } = selection;

  const isCardSelected = isSelected(item.id);
  const isCurrentlyActive = isMediaItemActive(item, currentAudioTrackId, activeBackground);
  const cardVariant = isCurrentlyActive ? 'positive' : isCardSelected ? 'selected' : 'default';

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
        onOpenCardContextMenu(item, event.clientX, event.clientY, isCardSelected && selectedIds.size > 1);
      }}
      className="group relative flex flex-col overflow-hidden"
    >
      <Surface tone="canvas" overflow="hidden" className="relative flex h-20 w-full items-center justify-center">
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

        <div className="absolute top-1 right-1 z-20 flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
          <Button
            variant="secondary"
            size="icon-xs"
            onClick={event => {
              event.stopPropagation();
              onPreviewItem(item);
            }}
            aria-label={`Visualizar ${item.name}`}
            title="Visualizar Prévia Ampliada"
          >
            <Eye className="h-2.5 w-2.5" />
          </Button>
          {!isCurrentlyActive && (
            <Button
              variant="destructive"
              size="icon-xs"
              onClick={event => {
                event.stopPropagation();
                onDeleteMedia(item.id);
              }}
              aria-label={`Remover ${item.name}`}
              title="Remover mídia"
            >
              <Trash2 className="h-2.5 w-2.5" />
            </Button>
          )}
        </div>

        <Surface
          tone="canvas-subtle"
          padding="px-xs"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex h-6 items-center"
        >
          <span className="block truncate text-caption font-medium text-foreground-strong">{item.name}</span>
        </Surface>
      </Surface>
    </Card>
  );
}
