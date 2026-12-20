/**
 * @module slices/songs/ui/components/SongSearchList
 * @description Lista de músicas encontradas na busca FTS5 com suporte a Drag & Drop para o Roteiro e semântica Preview vs Ao Vivo.
 */

import { Card } from '@ui/components/ui/card';
import { EmptyState } from '@ui/components/ui/empty-state';
import { LiveIndicator } from '@ui/components/ui/live-indicator';
import { Skeleton } from '@ui/components/ui/skeleton';
import type { SongSearchResult } from '../../contracts/song-contracts';

const SONG_SKELETON_SLOTS = [0, 1, 2, 3, 4, 5] as const;

/**
 * Propriedades da lista de resultados de busca de músicas.
 */
interface SongSearchListProps {
  songs: SongSearchResult[];
  isLoading: boolean;
  selectedSongId?: string | null;
  liveSongId?: string | null;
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
  onSelectSong,
  onProjectSong,
}: SongSearchListProps) {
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

  return (
    <div className="flex flex-col gap-1.5">
      {songs.map(song => {
        const isSelected = selectedSongId === song.id;
        const isLive = liveSongId === song.id;
        return (
          <Card
            key={song.id}
            variant={isLive ? 'default' : isSelected ? 'muted' : 'ghost'}
            padding="sm"
            gap="2xs"
            interactive
            draggable
            onDragStart={event => {
              event.dataTransfer.effectAllowed = 'copyMove';
              event.dataTransfer.setData(
                'application/lumen-item',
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
              {isLive && <LiveIndicator variant="dot" />}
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
      })}
    </div>
  );
}
