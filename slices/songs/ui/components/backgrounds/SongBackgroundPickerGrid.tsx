/**
 * @module slices/songs/ui/components/SongBackgroundPickerGrid
 * @description Grade 16:9 de seleção de fundos para músicas reutilizando `MediaThumbCard` com barra `glass-card`.
 */

import type { MediaItem } from '@slices/media/contracts/media-contracts';
import { MediaVideoThumb } from '@slices/media/ui/components/preview/MediaVideoThumb';
import { getMediaThumbUrl } from '@slices/media/ui/services/media-urls';
import { EmptyState } from '@ui/components/ui/empty-state';
import { Ban, Film, Image } from '@ui/components/ui/icons';
import { MediaThumbCard } from '@ui/components/ui/media-thumb-card';
import { ScrollArea } from '@ui/components/ui/scroll-area';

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
 * Renderiza a grade rolável de miniaturas 16:9 de fundos disponíveis usando `MediaThumbCard`.
 */
export function SongBackgroundPickerGrid({
  items,
  draftBgId,
  defaultThemeBgId,
  defaultLabel,
  onSelect,
  onConfirm,
}: SongBackgroundPickerGridProps) {
  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="grid grid-cols-2 gap-3 pr-2 sm:grid-cols-3" role="listbox" aria-label="Fundos disponíveis">
        <MediaThumbCard
          role="option"
          aria-selected={draftBgId === ''}
          variant={draftBgId === '' ? 'selected' : 'default'}
          aspectRatio="16/9"
          title={defaultLabel}
          onClick={() => onSelect('')}
          onDoubleClick={() => onConfirm('')}
          preview={
            defaultThemeBgId ? (
              <img
                src={getMediaThumbUrl(defaultThemeBgId)}
                alt={defaultLabel}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover opacity-85"
              />
            ) : (
              <Ban className="h-5 w-5 text-subtle-foreground" />
            )
          }
        />

        {items.map(media => {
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
              topRight={media.type === 'VIDEO' ? <Film className="h-3 w-3 text-foreground-strong" /> : undefined}
              preview={
                media.type === 'VIDEO' ? (
                  <MediaVideoThumb mediaId={media.id} alt={media.name} />
                ) : (
                  <img
                    src={getMediaThumbUrl(media.id)}
                    alt={media.name}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                )
              }
            />
          );
        })}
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
