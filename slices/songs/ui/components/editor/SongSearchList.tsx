/**
 * @module slices/songs/ui/components/SongSearchList
 * @description Lista de músicas encontradas na busca FTS5 com suporte a Drag & Drop para o Roteiro e semântica Preview vs Ao Vivo.
 */

import type { RefObject } from 'react';
import { Card } from '@ui/components/ui/card';
import { EmptyState } from '@ui/components/ui/empty-state';
import { Skeleton } from '@ui/components/ui/skeleton';
import { VirtualizedRows } from '@ui/components/ui/virtualized-rows';
import { useFixedRowVirtualizer } from '@ui/core/hooks/useFixedRowVirtualizer';
import type { SongSearchResult } from '../../../contracts/song-contracts';

const SONG_SKELETON_SLOTS = [0, 1, 2, 3, 4, 5] as const;
const SONG_ROW_ESTIMATE_PX = 62;

/**
 * Propriedades da lista de resultados de busca de músicas.
 */
interface SongSearchListProps {
  songs: SongSearchResult[];
  isLoading: boolean;
  selectedSongId?: string | null;
  liveSongId?: string | null;
  scrollContainerRef?: RefObject<HTMLElement | null>;
  onSelectSong: (songId: string) => void;
  onProjectSong?: (songId: string) => void;
}

/**
 * Renderiza a lista de músicas do catálogo com suporte a arraste para o roteiro.
 */
export function SongSearchList({
  songs,
  isLoading,
  selectedSongId,
  liveSongId,
  scrollContainerRef,
  onSelectSong,
  onProjectSong,
}: SongSearchListProps) {
  const virtualizer = useFixedRowVirtualizer(
    scrollContainerRef ? songs.length : 0,
    SONG_ROW_ESTIMATE_PX,
    4,
    scrollContainerRef ?? { current: null },
  );

  if (isLoading && songs.length === 0) {
    return (
      <div
        data-testid="songs-search-skeleton"
        aria-busy="true"
        aria-label="Carregando músicas"
        className="flex flex-col gap-1.5"
      >
        {SONG_SKELETON_SLOTS.map(slot => (
          <Card key={slot} variant="default" padding="sm" gap="xs" className="flex flex-col">
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="h-2.5 w-1/3" />
          </Card>
        ))}
      </div>
    );
  }

  if (songs.length === 0) {
    return <EmptyState title="Nenhuma música encontrada" />;
  }

  const renderSongCard = (song: SongSearchResult) => {
    const isSelected = selectedSongId === song.id;
    const isLive = liveSongId === song.id;
    return (
      <Card
        key={song.id}
        variant={isLive ? 'positive' : isSelected ? 'muted' : 'ghost'}
        padding="sm"
        gap="2xs"
        interactive
        draggable
        onDragStart={event => {
          event.dataTransfer.effectAllowed = 'copyMove';
          event.dataTransfer.setData(
            'application/cordis-item',
            JSON.stringify({
              type: 'SONG',
              title: song.title,
              songId: song.id,
              artist: song.artist,
            }),
          );
        }}
        onClick={() => onSelectSong(song.id)}
        onDoubleClick={() => onProjectSong?.(song.id)}
        className="relative flex flex-col"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs font-medium text-foreground">{song.title}</span>
        </div>
        {song.artist && <span className="truncate text-caption text-muted-foreground">{song.artist}</span>}
        {song.snippet && (
          <span
            className="truncate text-2xs italic text-subtle-foreground"
            dangerouslySetInnerHTML={{ __html: song.snippet }}
          />
        )}
      </Card>
    );
  };

  if (scrollContainerRef) {
    return (
      <VirtualizedRows
        totalSize={virtualizer.totalSize}
        virtualItems={virtualizer.virtualItems}
        renderRow={virtualRow => {
          const song = songs[virtualRow.index];
          if (!song) return null;
          return <div className="pb-1.5">{renderSongCard(song)}</div>;
        }}
      />
    );
  }

  return <div className="flex flex-col gap-1.5">{songs.map(renderSongCard)}</div>;
}
