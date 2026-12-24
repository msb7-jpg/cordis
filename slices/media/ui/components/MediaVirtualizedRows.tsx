/**
 * @module slices/media/ui/components/MediaVirtualizedRows
 * @description Grade virtualizada de 2 colunas para renderização eficiente de cards de mídia.
 */

import type { MediaItem } from '../../contracts/media-contracts';
import type { VirtualRowItem } from '../hooks/useFixedRowVirtualizer';
import { MediaGridCard } from './MediaGridCard';

/** Propriedades da grade virtualizada de linhas de mídia. */
interface MediaVirtualizedRowsProps {
  totalSize: number;
  virtualItems: VirtualRowItem[];
  mediaRows: MediaItem[][];
}

/**
 * Renderiza somente as linhas visíveis da grade de mídias posicionadas absolutamente.
 */
export function MediaVirtualizedRows({ totalSize, virtualItems, mediaRows }: MediaVirtualizedRowsProps) {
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
            {pair.map(item => (
              <MediaGridCard key={item.id} item={item} />
            ))}
          </div>
        );
      })}
    </div>
  );
}
