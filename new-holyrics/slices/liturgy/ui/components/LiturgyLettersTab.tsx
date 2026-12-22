/**
 * @module slices/liturgy/ui/components/LiturgyLettersTab
 * @description Aba de Letras e Busca Bíblica Rápida da Coluna 1 do operador.
 */

import { Loader2, Upload, History } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { SearchInput } from '@ui/components/ui/input';
import { Surface } from '@ui/components/ui/surface';
import type { SongSearchResult } from '@slices/songs/contracts/song-contracts';
import { SongSearchList } from '@slices/songs/ui/components/SongSearchList';
import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';
import { BibleQuickLookupCard } from '@slices/bible/ui/components/BibleQuickLookupCard';

/**
 * Propriedades da aba de letras e busca bíblica rápida.
 */
interface LiturgyLettersTabProps {
  songs: SongSearchResult[];
  songQuery: string;
  isLoadingSongs: boolean;
  selectedSongId?: string | null;
  liveSongId: string | null;
  bibleLookupResult?: BibleLookupResponse | null;
  onChangeSongQuery?: (query: string) => void;
  onSelectSong?: (songId: string) => void;
  onProjectSong?: (songId: string) => void;
  onSelectBible?: (lookup: BibleLookupResponse) => void;
  onAddBibleToLiturgy?: (lookup: BibleLookupResponse) => void;
  onOpenSongImporter?: () => void;
  onOpenSongHistory?: () => void;
}

/**
 * Renderiza o buscador instantâneo de músicas e referências bíblicas com atalhos de histórico e importação.
 */
export function LiturgyLettersTab({
  songs,
  songQuery,
  isLoadingSongs,
  selectedSongId,
  liveSongId,
  bibleLookupResult,
  onChangeSongQuery,
  onSelectSong,
  onProjectSong,
  onSelectBible,
  onAddBibleToLiturgy,
  onOpenSongImporter,
  onOpenSongHistory,
}: LiturgyLettersTabProps) {
  return (
    <Surface tone="canvas" radius="md" overflow="hidden" className="flex flex-1 min-h-0 flex-col">
      <Surface
        tone="canvas"
        border="bottom"
        padding="bar-sm"
        gap="xs"
        className="flex items-center justify-between shrink-0"
      >
        <SearchInput
          size="xs"
          containerClassName="flex-1 min-w-22"
          placeholder="Filtrar louvor ou versículo (ex: jo 3 16)..."
          value={songQuery}
          onChange={event => onChangeSongQuery?.(event.target.value)}
          trailing={isLoadingSongs ? <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" /> : undefined}
        />

        <div className="flex shrink-0 items-center gap-1">
          <Button
            variant="secondary"
            size="icon-xs"
            onClick={onOpenSongHistory}
            title="Histórico e músicas mais cantadas"
            aria-label="Histórico"
          >
            <History className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Button>
          <Button
            variant="secondary"
            size="xs"
            onClick={onOpenSongImporter}
            title="Importar ou cadastrar música"
            className="shrink-0"
          >
            <Upload className="h-3 w-3" strokeWidth={1.75} />
            <span>Importar</span>
          </Button>
        </div>
      </Surface>

      <div className="flex flex-1 min-h-0 flex-col gap-1.5 overflow-y-auto p-2.5 text-xs">
        {bibleLookupResult && onSelectBible && (
          <BibleQuickLookupCard
            lookup={bibleLookupResult}
            onProject={onSelectBible}
            onAddToLiturgy={onAddBibleToLiturgy}
          />
        )}
        <SongSearchList
          songs={songs}
          isLoading={isLoadingSongs}
          selectedSongId={selectedSongId}
          liveSongId={liveSongId}
          onSelectSong={songId => onSelectSong?.(songId)}
          onProjectSong={onProjectSong}
        />
      </div>
    </Surface>
  );
}
