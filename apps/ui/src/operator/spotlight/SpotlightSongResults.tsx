/**
 * @module ui/operator/spotlight/SpotlightSongResults
 * @description Grupo de louvores e canções para a Command Palette.
 */

import { Music } from '@ui/components/ui/icons';
import { Command } from 'cmdk';
import type { SongSearchResult } from '@slices/songs/contracts/song-contracts';

/**
 * Propriedades do grupo de resultados musicais no Spotlight.
 */
interface SpotlightSongResultsProps {
  songs?: SongSearchResult[];
  onSelectSong: (songId: string) => void;
}

/**
 * Renderiza o grupo de músicas encontradas dentro do cmdk.
 */
export function SpotlightSongResults({ songs = [], onSelectSong }: SpotlightSongResultsProps) {
  if (songs.length === 0) return null;

  return (
    <Command.Group heading="Acervo de Louvores">
      {songs.map(song => (
        <Command.Item
          key={song.id}
          value={`song_${song.id}`}
          onSelect={() => onSelectSong(song.id)}
          className="flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-xs text-foreground-soft transition data-[selected=true]:bg-accent-strong/20 data-[selected=true]:text-foreground-strong"
        >
          <div className="flex items-center gap-2.5">
            <Music className="h-4 w-4 shrink-0 text-muted-foreground" />
            <div>
              <p className="font-medium text-foreground">{song.title}</p>
              {song.artist && <p className="text-caption text-muted-foreground">{song.artist}</p>}
            </div>
          </div>
          {song.snippet && (
            <span
              className="max-w-xs truncate text-caption italic text-muted-foreground"
              dangerouslySetInnerHTML={{ __html: song.snippet }}
            />
          )}
        </Command.Item>
      ))}
    </Command.Group>
  );
}
