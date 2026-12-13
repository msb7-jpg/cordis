/**
 * @module slices/liturgy/ui/components/LiturgyLettersTab
 * @description Aba de Letras e Busca Bíblica Rápida da Coluna 1 do operador.
 */

import { Loader2, Upload, Search, History } from 'lucide-react';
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
  onOpenSongImporter?: () => void;
  onOpenSongHistory?: () => void;
}

/**
 * Renderiza o buscador instantâneo de músicas e referências bíblicas com atalhos de histórico e importação.
 *
 * @param props - Propriedades da aba Letras.
 * @returns Elemento JSX da aba de letras.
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
  onOpenSongImporter,
  onOpenSongHistory,
}: LiturgyLettersTabProps) {
  return (
    <div className="flex flex-1 min-h-0 flex-col rounded-md bg-zinc-950 text-zinc-200 overflow-hidden">
      <div className="flex items-center justify-between gap-1.5 border-b border-zinc-800/80 bg-zinc-950 p-2 shrink-0">
        <div className="relative flex-1 min-w-[90px]">
          <Search className="absolute left-2 top-1.5 h-3 w-3 text-zinc-400" />
          <input
            type="text"
            placeholder="Filtrar hino ou versículo (ex: jo 3 16)..."
            value={songQuery}
            onChange={event => onChangeSongQuery?.(event.target.value)}
            className="w-full rounded-md bg-zinc-900 border border-zinc-800 pl-6 pr-6 py-1 text-[11px] text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-600"
          />
          {isLoadingSongs && <Loader2 className="absolute right-2 top-1.5 h-3 w-3 animate-spin text-zinc-400" />}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onOpenSongHistory}
            title="Histórico e músicas mais cantadas"
            aria-label="Histórico"
            className="rounded-md bg-zinc-900 border border-zinc-800 p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 transition"
          >
            <History className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={onOpenSongImporter}
            title="Importar ou cadastrar música"
            className="flex items-center gap-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 px-2.5 py-1 text-[11px] font-medium text-zinc-200 transition shrink-0"
          >
            <Upload className="h-3 w-3 text-zinc-400" strokeWidth={1.75} />
            <span>Importar</span>
          </button>
        </div>
      </div>

      <div className="flex flex-1 min-h-0 flex-col gap-1.5 overflow-y-auto p-2.5 text-xs">
        {bibleLookupResult && onSelectBible && (
          <BibleQuickLookupCard lookup={bibleLookupResult} onProject={onSelectBible} />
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
    </div>
  );
}
