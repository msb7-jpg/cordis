/**
 * @module slices/media/ui/components/MediaGridCard
 * @description Card individual de mídia (imagem, vídeo ou áudio) com miniatura lazy, drag-and-drop e ações rápidas.
 */

import { useSignal } from '@preact/signals-react';
import { Film, Music, Radio, Trash2, Eye } from 'lucide-react';
import type { MediaItem } from '../../contracts/media-contracts';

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
  const thumbUrl = `/api/media/thumb/${encodeURIComponent(item.id)}`;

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

  if (item.type === 'VIDEO') {
    return <Film className="h-5 w-5 text-zinc-400/75" />;
  }

  return <Music className="h-5 w-5 text-zinc-400" />;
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
    <div
      data-selectable-id={item.id}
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
        onApplyBackground(item);
      }}
      onDoubleClick={() => onProjectMedia?.(item)}
      onContextMenu={event => {
        event.preventDefault();
        event.stopPropagation();
        onOpenContextMenu(event.clientX, event.clientY, isCardSelected && selectedIds.size > 1);
      }}
      className={`group relative flex flex-col rounded-md cursor-pointer overflow-hidden border transition ${
        isCardSelected
          ? 'border-sky-400/80 ring-2 ring-sky-400/70 bg-sky-950/25'
          : isCurrentlyActive
            ? 'border-zinc-200 ring-1 ring-zinc-200 bg-zinc-900'
            : 'border-zinc-800/80 bg-zinc-900/50 hover:bg-zinc-900 hover:border-zinc-700'
      }`}
    >
      <div className="relative h-16 w-full bg-black flex items-center justify-center overflow-hidden">
        <MediaThumb item={item} />

        <span className="absolute left-1 top-1 rounded bg-zinc-950/85 px-1 py-0.5 text-[9px] font-mono text-zinc-300 border border-zinc-800/80">
          {item.type === 'VIDEO' ? 'VÍDEO' : item.type === 'AUDIO' ? 'ÁUDIO' : 'IMG'}
        </span>

        <div className="opacity-0 group-hover:opacity-100 absolute right-1 top-1 flex items-center gap-1 transition">
          <button
            type="button"
            onClick={event => {
              event.stopPropagation();
              onPreviewItem(item);
            }}
            title="Visualizar Preview Ampliado"
            className="rounded bg-black/75 p-1 text-zinc-200 hover:text-white transition"
          >
            <Eye className="h-2.5 w-2.5" />
          </button>
          {!isCurrentlyActive && (
            <button
              type="button"
              onClick={event => {
                event.stopPropagation();
                onDeleteMedia(item.id);
              }}
              title="Remover mídia"
              className="rounded bg-black/75 p-1 text-red-400 hover:text-red-300 transition"
            >
              <Trash2 className="h-2.5 w-2.5" />
            </button>
          )}
        </div>

        {isCurrentlyActive && (
          <span
            data-testid="live-indicator"
            aria-label="Ao vivo"
            title="Fundo ao vivo no telão"
            className="absolute right-1 bottom-1 inline-flex items-center justify-center rounded-full bg-zinc-950/85 p-1 text-emerald-400 border border-emerald-500/30"
          >
            <Radio className="h-2.5 w-2.5 animate-pulse" strokeWidth={2} />
          </span>
        )}
      </div>

      <div className="p-1.5">
        <div className="truncate text-[11px] font-medium text-zinc-200">{item.name}</div>
      </div>
    </div>
  );
}
