/**
 * @module slices/media/ui/components/MediaVirtualizedRows
 * @description Grade virtualizada de 2 colunas para renderização eficiente de cards de mídia.
 */

import type { BackgroundLayer } from '@cordis/core';
import type { MediaItem } from '../../contracts/media-contracts';
import type { VirtualRowItem } from '../hooks/useFixedRowVirtualizer';
import { getMediaStreamUrl } from '../services/media-urls';
import { MediaGridCard } from './MediaGridCard';

/** Propriedades da grade virtualizada de linhas de mídia. */
interface MediaVirtualizedRowsProps {
  totalSize: number;
  virtualItems: VirtualRowItem[];
  mediaRows: MediaItem[][];
  activeBackground?: BackgroundLayer;
  currentAudioTrackId: string | null;
  selectedIds: Set<string>;
  filteredMedia: MediaItem[];
  isMarqueeActive: boolean;
  isSelected: (itemId: string) => boolean;
  onItemClick: (itemId: string, event: React.MouseEvent) => { handledAsMultiSelect: boolean };
  onApplyBackground: (item: MediaItem) => void;
  onProjectMedia?: (item: MediaItem) => void;
  onDragMediaItem?: (event: React.DragEvent, item: MediaItem) => void;
  onPreviewItem: (item: MediaItem) => void;
  onDeleteMedia: (itemId: string) => void;
  onOpenCardContextMenu: (item: MediaItem, posX: number, posY: number, isBatch: boolean) => void;
}

/**
 * Renderiza somente as linhas visíveis da grade de mídias posicionadas absolutamente.
 */
export function MediaVirtualizedRows({
  totalSize,
  virtualItems,
  mediaRows,
  activeBackground,
  currentAudioTrackId,
  selectedIds,
  filteredMedia,
  isMarqueeActive,
  isSelected,
  onItemClick,
  onApplyBackground,
  onProjectMedia,
  onDragMediaItem,
  onPreviewItem,
  onDeleteMedia,
  onOpenCardContextMenu,
}: MediaVirtualizedRowsProps) {
  return (
    <div style={{ height: `${totalSize}px`, width: '100%', position: 'relative' }}>
      {virtualItems.map(virtualRow => {
        const pair = mediaRows[virtualRow.index] ?? [];
        return (
          <div
            key={virtualRow.index}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              transform: `translateY(${virtualRow.start}px)`,
            }}
            className="grid grid-cols-2 gap-2 pb-2"
          >
            {pair.map(item => {
              const relativeStreamUrl = `/api/media/stream/${encodeURIComponent(item.id)}`;
              const resolvedStreamUrl = getMediaStreamUrl(item.id);
              const isCurrentlyActive =
                (item.type === 'AUDIO' && currentAudioTrackId === item.id) ||
                activeBackground?.source === item.path ||
                activeBackground?.source === relativeStreamUrl ||
                activeBackground?.source === resolvedStreamUrl;
              return (
                <MediaGridCard
                  key={item.id}
                  item={item}
                  isCurrentlyActive={isCurrentlyActive}
                  isCardSelected={isSelected(item.id)}
                  selectedIds={selectedIds}
                  filteredMedia={filteredMedia}
                  isMarqueeActive={isMarqueeActive}
                  onItemClick={onItemClick}
                  onApplyBackground={onApplyBackground}
                  onProjectMedia={onProjectMedia}
                  onDragMediaItem={onDragMediaItem}
                  onPreviewItem={onPreviewItem}
                  onDeleteMedia={onDeleteMedia}
                  onOpenContextMenu={(posX, posY, isBatch) => onOpenCardContextMenu(item, posX, posY, isBatch)}
                />
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
