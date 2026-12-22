/**
 * @module slices/media/ui/components/MediaGridCard
 * @description Card individual de mídia (imagem, vídeo ou áudio) com miniatura lazy, drag-and-drop e ações rápidas.
 */

import { useSignal } from '@preact/signals-react';
import { Film, Music, Radio, Trash2, Eye } from 'lucide-react';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { Surface } from '@ui/components/ui/surface';
import type { MediaItem } from '../../contracts/media-contracts';
import { getMediaThumbUrl } from '../services/media-urls';
import { useVideoThumbnailFallback } from '../hooks/useVideoThumbnailFallback';

/** Propriedades de um card de mídia na grade virtualizada. */
interface MediaGridCardProps {
  item: MediaItem;
  isCurrentlyActive: boolean;
  isCardSelected: boolean;
  selectedIds: Set<string>;
  filteredMedia: MediaItem[];
  isMarqueeActive: boolean;
  onItemClick: (id: string, event: React.MouseEvent) => { handledAsMultiSelect: boolean };
  onApplyBackground: (item: MediaItem) => void;
  onProjectMedia?: (item: MediaItem) => void;
  onDragMediaItem?: (event: React.DragEvent, item: MediaItem) => void;
  onPreviewItem: (item: MediaItem) => void;
  onDeleteMedia: (itemId: string) => void;
  onOpenContextMenu: (posX: number, posY: number, isBatch: boolean) => void;
}

function MediaThumb({ item }: { item: MediaItem }) {
  const hasError = useSignal(false);
  const thumbUrl = getMediaThumbUrl(item.id);
  const fallbackThumbUrl = useVideoThumbnailFallback(item.id, item.type === 'VIDEO', hasError.value);

  if (item.type === 'IMAGE' || (item.type === 'VIDEO' && !hasError.value)) {
    return (
      <img
        src={thumbUrl}
        alt={item.name}
        loading="lazy"
        decoding="async"
        onError={() => {
          hasError.value = true;
        }}
        className="h-full w-full object-cover"
      />
    );
  }

  if (item.type === 'VIDEO' && fallbackThumbUrl) {
    return <img src={fallbackThumbUrl} alt={item.name} className="h-full w-full object-cover" />;
  }

  if (item.type === 'VIDEO') {
    return <Film className="h-5 w-5 text-muted-foreground" />;
  }

  return <Music className="h-5 w-5 text-muted-foreground" />;
}

/**
 * Renderiza um card interativo e arrastável para um item de imagem, vídeo ou áudio.
 */
export function MediaGridCard({
  item,
  isCurrentlyActive,
  isCardSelected,
  selectedIds,
  filteredMedia,
  isMarqueeActive,
  onItemClick,
  onApplyBackground,
  onProjectMedia,
  onDragMediaItem,
  onPreviewItem,
  onDeleteMedia,
  onOpenContextMenu,
}: MediaGridCardProps) {
  const streamUrl = `/api/media/stream/${encodeURIComponent(item.id)}`;

  return (
    <Card
      role="group"
      data-selectable-id={item.id}
      variant={isCardSelected ? 'selected' : isCurrentlyActive ? 'active' : 'default'}
      padding="none"
      interactive
      draggable
      onDragStart={event => {
        const dragItems =
          isCardSelected && selectedIds.size > 1 ? filteredMedia.filter(entry => selectedIds.has(entry.id)) : [item];
        event.dataTransfer.effectAllowed = 'copyMove';
        event.dataTransfer.setData(
          'application/lumen-items',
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
          'application/lumen-item',
          JSON.stringify({
            type: 'MEDIA',
            title: item.name,
            mediaSrc: streamUrl,
            mediaType: item.type,
          }),
        );
        event.dataTransfer.setData(
          'application/lumen-move-ids',
          JSON.stringify({ kind: 'MEDIA', ids: dragItems.map(entry => entry.id) }),
        );
        onDragMediaItem?.(event, item);
      }}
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
        onOpenContextMenu(event.clientX, event.clientY, isCardSelected && selectedIds.size > 1);
      }}
      className="group relative flex flex-col overflow-hidden"
    >
      <Surface tone="canvas" overflow="hidden" className="relative flex h-16 w-full items-center justify-center">
        <MediaThumb item={item} />

        <Badge variant="default" size="xs" className="absolute top-1 left-1">
          {item.type === 'VIDEO' ? 'VÍDEO' : item.type === 'AUDIO' ? 'ÁUDIO' : 'IMG'}
        </Badge>

        <div className="absolute top-1 right-1 flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
          <Button
            variant="secondary"
            size="icon-xs"
            onClick={event => {
              event.stopPropagation();
              onPreviewItem(item);
            }}
            aria-label={`Visualizar ${item.name}`}
            title="Visualizar Preview Ampliado"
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

        {isCurrentlyActive && (
          <Surface
            tone="canvas-subtle"
            border="positive"
            radius="full"
            padding="2xs"
            data-testid="live-indicator"
            aria-label="Ao vivo"
            title="Fundo ao vivo no telão"
            className="absolute right-1 bottom-1 inline-flex items-center justify-center"
          >
            <Radio className="h-2.5 w-2.5 animate-pulse text-live-foreground" strokeWidth={2} />
          </Surface>
        )}
      </Surface>

      <div className="p-1.5">
        <div className="truncate text-caption font-medium text-foreground-secondary">{item.name}</div>
      </div>
    </Card>
  );
}
