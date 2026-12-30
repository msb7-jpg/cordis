/**
 * @module slices/songs/ui/components/SongBackgroundPickerGrid
 * @description Grade 16:9 de seleção de fundos para músicas com cartão "Padrão do Tema" e suporte a vídeos.
 */

import type { MediaItem } from '@slices/media/contracts/media-contracts';
import { getMediaThumbUrl } from '@slices/media/ui/services/media-urls';
import { Card } from '@ui/components/ui/card';
import { EmptyState } from '@ui/components/ui/empty-state';
import { Ban, Film, Image } from '@ui/components/ui/icons';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { Surface } from '@ui/components/ui/surface';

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
 * Renderiza a grade rolável de miniaturas 16:9 de fundos disponíveis.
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
        <Card
          role="option"
          aria-selected={draftBgId === ''}
          variant={draftBgId === '' ? 'selected' : 'default'}
          padding="none"
          interactive
          onClick={() => onSelect('')}
          onDoubleClick={() => onConfirm('')}
          className="flex flex-col overflow-hidden"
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
              <Ban className="h-5 w-5 text-subtle-foreground" />
            )}
          </Surface>
          <span className="truncate px-2 py-1.5 text-center text-2xs font-medium text-muted-foreground">
            {defaultLabel}
          </span>
        </Card>

        {items.map(media => {
          const isSelected = draftBgId === media.id;
          return (
            <Card
              key={media.id}
              role="option"
              aria-selected={isSelected}
              variant={isSelected ? 'selected' : 'default'}
              padding="none"
              interactive
              onClick={() => onSelect(media.id)}
              onDoubleClick={() => onConfirm(media.id)}
              title={media.name}
              className="flex flex-col overflow-hidden"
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
                    className="absolute right-1.5 bottom-1.5 inline-flex items-center justify-center"
                  >
                    <Film className="h-3 w-3 text-foreground-strong" />
                  </Surface>
                )}
              </Surface>
              <span className="truncate px-2 py-1.5 text-2xs font-medium text-foreground-soft">{media.name}</span>
            </Card>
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
