/**
 * @module slices/songs/ui/components/SongBackgroundPickerGrid
 * @description Grade 16:9 virtualizada de seleção de fundos para músicas reutilizando `MediaThumbCard` com blur-up progressivo.
 */

import type { MediaItem } from '@slices/media/contracts/media-contracts';
import { MediaVideoThumb } from '@slices/media/ui/components/preview/MediaVideoThumb';
import { getMediaThumbUrl, getMediaTinyThumbUrl } from '@slices/media/ui/services/media-urls';
import { EmptyState } from '@ui/components/ui/empty-state';
import { Ban, Film, Image } from '@ui/components/ui/icons';
import { MediaThumbCard } from '@ui/components/ui/media-thumb-card';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { VirtualizedRows } from '@ui/components/ui/virtualized-rows';
import { useFixedRowVirtualizer } from '@ui/core/hooks/useFixedRowVirtualizer';
import { useScrollViewportRef } from '@ui/core/hooks/useScrollViewportRef';
import { chunkIntoRows } from '@ui/core/utils/chunk-rows';

const PICKER_COLUMNS = 3;
const PICKER_ROW_ESTIMATE_PX = 124;

type PickerCell = { kind: 'default' } | { kind: 'media'; media: MediaItem };

/**
 * Propriedades da grade 16:9 do seletor de fundos de música.
 */
interface SongBackgroundPickerGridProps {
  items: MediaItem[];
  draftBgId: string;
  defaultThemeBgId: string | null;
  defaultLabel: string;
  onSelect: (mediaId: string) => void;
  onConfirm: (mediaId: string) => void;
}

/**
 * Renderiza a grade rolável e virtualizada de miniaturas 16:9 de fundos disponíveis usando `MediaThumbCard`.
 */
export function SongBackgroundPickerGrid({
  items,
  draftBgId,
  defaultThemeBgId,
  defaultLabel,
  onSelect,
  onConfirm,
}: SongBackgroundPickerGridProps) {
  const scrollContainerRef = useScrollViewportRef();
  const cells: PickerCell[] = [{ kind: 'default' }, ...items.map((media): PickerCell => ({ kind: 'media', media }))];
  const rows = chunkIntoRows(cells, PICKER_COLUMNS);
  const { totalSize, virtualItems } = useFixedRowVirtualizer(
    rows.length,
    PICKER_ROW_ESTIMATE_PX,
    3,
    scrollContainerRef,
  );

  return (
    <ScrollArea viewportRef={scrollContainerRef} className="min-h-0 flex-1">
      <div className="pr-2" role="listbox" aria-label="Fundos disponíveis">
        <VirtualizedRows
          totalSize={totalSize}
          virtualItems={virtualItems}
          renderRow={virtualRow => {
            const rowCells = rows[virtualRow.index] ?? [];
            return (
              <div className="grid grid-cols-2 gap-3 pb-3 sm:grid-cols-3">
                {rowCells.map(cell => {
                  if (cell.kind === 'default') {
                    return (
                      <MediaThumbCard
                        key="default-theme-bg"
                        role="option"
                        aria-selected={draftBgId === ''}
                        variant={draftBgId === '' ? 'selected' : 'default'}
                        aspectRatio="16/9"
                        title={defaultLabel}
                        onClick={() => onSelect('')}
                        onDoubleClick={() => onConfirm('')}
                        progressiveImage={
                          defaultThemeBgId
                            ? {
                                src: getMediaThumbUrl(defaultThemeBgId),
                                placeholderSrc: getMediaTinyThumbUrl(defaultThemeBgId),
                                alt: defaultLabel,
                                className: 'opacity-85',
                              }
                            : undefined
                        }
                        preview={<Ban className="h-5 w-5 text-subtle-foreground" />}
                      />
                    );
                  }

                  const { media } = cell;
                  const isSelected = draftBgId === media.id;
                  return (
                    <MediaThumbCard
                      key={media.id}
                      role="option"
                      aria-selected={isSelected}
                      variant={isSelected ? 'selected' : 'default'}
                      aspectRatio="16/9"
                      title={media.name}
                      thumbId={media.id}
                      onClick={() => onSelect(media.id)}
                      onDoubleClick={() => onConfirm(media.id)}
                      topRight={
                        media.type === 'VIDEO' ? <Film className="h-3 w-3 text-foreground-strong" /> : undefined
                      }
                      progressiveImage={
                        media.type === 'IMAGE'
                          ? {
                              src: getMediaThumbUrl(media.id),
                              placeholderSrc: getMediaTinyThumbUrl(media.id),
                              alt: media.name,
                            }
                          : undefined
                      }
                      preview={
                        media.type === 'VIDEO' ? (
                          <MediaVideoThumb mediaId={media.id} alt={media.name} />
                        ) : (
                          <Image className="h-5 w-5 text-muted-foreground" />
                        )
                      }
                    />
                  );
                })}
              </div>
            );
          }}
        />
      </div>

      {items.length === 0 && (
        <EmptyState
          size="sm"
          icon={<Image className="h-6 w-6 opacity-40" />}
          title="Nenhum fundo encontrado com os filtros atuais."
          className="mt-6"
        />
      )}
    </ScrollArea>
  );
}
