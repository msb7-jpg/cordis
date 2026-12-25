/**
 * @module slices/songs/ui/components/SongBackgroundCarousel
 * @description Carrossel horizontal de miniaturas 16:9 para seleção intuitiva de fundo de música.
 */

import { Film, Ban } from '@ui/components/ui/icons';
import { Card } from '@ui/components/ui/card';
import { Surface } from '@ui/components/ui/surface';
import type { MediaItem } from '@slices/media/contracts/media-contracts';
import { getMediaThumbUrl } from '@slices/media/ui/services/media-urls';

/**
 * Propriedades do carrossel horizontal de seleção de fundo da música.
 */
interface SongBackgroundCarouselProps {
  mediaItems: MediaItem[];
  selectedBgId: string;
  defaultThemeBgId?: string | null;
  onSelectBgId: (mediaId: string) => void;
}

/**
 * Renderiza uma tira horizontal rolável com cartões de pré-visualização 16:9 para associar fundo à música.
 *
 * @param props - Lista de mídias `WORSHIP_BG`, ID selecionado e callback de seleção.
 * @returns Carrossel horizontal interativo.
 */
export function SongBackgroundCarousel({
  mediaItems,
  selectedBgId,
  defaultThemeBgId = null,
  onSelectBgId,
}: SongBackgroundCarouselProps) {
  const isNoneSelected = selectedBgId === '';
  const defaultMediaItem = defaultThemeBgId ? mediaItems.find(item => item.id === defaultThemeBgId) : undefined;
  const defaultLabel = defaultThemeBgId ? 'Padrão do Tema' : 'Nenhum';

  return (
    <div
      className="flex gap-2 overflow-x-auto pb-1.5 pr-1"
      role="listbox"
      aria-label="Fundo associado à música"
      data-testid="song-bg-carousel"
    >
      <Card
        role="option"
        aria-selected={isNoneSelected}
        variant={isNoneSelected ? 'selected' : 'default'}
        padding="none"
        interactive
        onClick={() => onSelectBgId('')}
        title={
          defaultThemeBgId
            ? `Usa o fundo global do tema${defaultMediaItem ? `: ${defaultMediaItem.name}` : ''}`
            : 'Sem fundo próprio'
        }
        className="flex w-28 shrink-0 flex-col overflow-hidden"
      >
        <Surface
          tone="canvas"
          overflow="hidden"
          className="relative flex aspect-video w-full items-center justify-center"
        >
          {defaultThemeBgId ? (
            <img
              src={getMediaThumbUrl(defaultThemeBgId)}
              alt={defaultLabel}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover opacity-85"
            />
          ) : (
            <Ban className="h-4 w-4 text-subtle-foreground" strokeWidth={1.75} />
          )}
        </Surface>
        <span className="truncate px-2 py-1 text-center text-2xs font-medium text-muted-foreground">
          {defaultLabel}
        </span>
      </Card>

      {mediaItems.map(media => {
        const isSelected = selectedBgId === media.id;
        return (
          <Card
            key={media.id}
            role="option"
            aria-selected={isSelected}
            variant={isSelected ? 'selected' : 'default'}
            padding="none"
            interactive
            onClick={() => onSelectBgId(media.id)}
            title={media.name}
            className="flex w-28 shrink-0 flex-col overflow-hidden"
          >
            <Surface
              tone="canvas"
              overflow="hidden"
              className="relative flex aspect-video w-full items-center justify-center"
            >
              <img
                src={getMediaThumbUrl(media.id)}
                alt={media.name}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
              {media.type === 'VIDEO' && (
                <Surface
                  tone="scrim-soft"
                  radius="full"
                  padding="2xs"
                  className="absolute right-1 bottom-1 inline-flex items-center justify-center"
                >
                  <Film className="h-2.5 w-2.5 text-foreground-strong" strokeWidth={2} />
                </Surface>
              )}
            </Surface>
            <span className="truncate px-2 py-1 text-2xs font-medium text-foreground-soft">{media.name}</span>
          </Card>
        );
      })}
    </div>
  );
}
