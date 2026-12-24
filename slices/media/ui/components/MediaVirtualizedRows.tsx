/**
 * @module slices/media/ui/components/MediaVirtualizedRows
 * @description Grade virtualizada de 2 colunas para renderização eficiente de cards de mídia.
 */

import type { MediaVirtualizedRowsActions, MediaVirtualizedRowsState } from '../types/media-grid-types';
import { getMediaStreamUrl } from '../services/media-urls';
import { MediaGridCard } from './MediaGridCard';

/** Propriedades da grade virtualizada de linhas de mídia. */
interface MediaVirtualizedRowsProps {
  state: MediaVirtualizedRowsState;
  actions: MediaVirtualizedRowsActions;
}

/**
 * Renderiza somente as linhas visíveis da grade de mídias posicionadas absolutamente.
 */
export function MediaVirtualizedRows({ state, actions }: MediaVirtualizedRowsProps) {
  const {
    totalSize,
    virtualItems,
    mediaRows,
    activeBackground,
    currentAudioTrackId,
    selectedIds,
    filteredMedia,
    isMarqueeActive,
    isSelected,
  } = state;
  const {
    onItemClick,
    onApplyBackground,
    onProjectMedia,
    onDragMediaItem,
    onPreviewItem,
    onDeleteMedia,
    onOpenCardContextMenu,
  } = actions;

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
                  state={{
                    item,
                    isCurrentlyActive,
                    isCardSelected: isSelected(item.id),
                    selectedIds,
                    filteredMedia,
                    isMarqueeActive,
                  }}
                  actions={{
                    onItemClick,
                    onApplyBackground,
                    onProjectMedia,
                    onDragMediaItem,
                    onPreviewItem,
                    onDeleteMedia,
                    onOpenContextMenu: (posX, posY, isBatch) => onOpenCardContextMenu(item, posX, posY, isBatch),
                  }}
                />
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
