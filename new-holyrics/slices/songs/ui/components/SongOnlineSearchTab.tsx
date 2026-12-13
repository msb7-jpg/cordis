/**
 * @module slices/songs/ui/components/SongOnlineSearchTab
 * @description Aba de busca online de letras sem API key (LRCLIB + Letras) com pré-visualização e importação direta.
 */

import { Search, Loader2, Upload } from 'lucide-react';
import { Button } from '@ui/components/ui/button';
import { Input } from '@ui/components/ui/input';
import type { Song } from '../../contracts/song-contracts';
import type { OnlineSearchResult } from '../utils/song-importer-helpers';

/**
 * Propriedades da aba de busca online de letras.
 */
interface SongOnlineSearchTabProps {
  query: string;
  results: OnlineSearchResult[];
  isSearching: boolean;
  isFetchingLyrics: boolean;
  isSaving: boolean;
  previewSong: Song | null;
  onChangeQuery: (value: string) => void;
  onSearch: (event?: React.FormEvent) => void;
  onSelectResult: (musId: string) => void;
  onLoadIntoEditor: (song: Song) => void;
  onSaveDirect: (song: Song) => void;
}

/**
 * Renderiza a busca online de letras com painel de resultados e pré-visualização completa.
 *
 * @param props - Propriedades da aba de busca online.
 * @returns Elemento JSX da aba de busca online.
 */
export function SongOnlineSearchTab({
  query,
  results,
  isSearching,
  isFetchingLyrics,
  isSaving,
  previewSong,
  onChangeQuery,
  onSearch,
  onSelectResult,
  onLoadIntoEditor,
  onSaveDirect,
}: SongOnlineSearchTabProps) {
  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={onSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
          <Input
            value={query}
            onChange={event => onChangeQuery(event.target.value)}
            placeholder="Buscar música ou artista na internet (ex: Porque Ele Vive, Bondade de Deus)..."
            className="pl-9"
          />
        </div>
        <Button type="submit" disabled={isSearching || !query.trim()}>
          {isSearching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
          <span>Buscar</span>
        </Button>
      </form>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-1.5 max-h-[360px] overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-950/50 p-3">
          <span className="mb-1 text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
            Resultados ({results.length})
          </span>
          {results.length === 0 ? (
            <p className="py-10 text-center text-zinc-500">
              Digite o nome da música acima para buscar online gratuitamente.
            </p>
          ) : (
            results.map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectResult(item.id)}
                className="flex items-center justify-between rounded-md bg-zinc-900 hover:bg-zinc-800 px-3 py-2 text-left transition"
              >
                <div className="min-w-0 pr-2">
                  <p className="font-semibold text-zinc-100 truncate">{item.title}</p>
                  <p className="text-[11px] text-zinc-400 truncate">{item.band}</p>
                </div>
                {item.source && (
                  <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[9px] font-semibold text-zinc-200 shrink-0">
                    {item.source}
                  </span>
                )}
              </button>
            ))
          )}
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-950/50 p-3 max-h-[360px]">
          {isFetchingLyrics ? (
            <div className="flex flex-1 items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
            </div>
          ) : previewSong ? (
            <>
              <div className="mb-2 border-b border-zinc-800 pb-2">
                <h3 className="text-sm font-semibold text-white">{previewSong.title}</h3>
                <p className="text-[11px] text-zinc-400">{previewSong.artist}</p>
              </div>
              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 text-zinc-200">
                {previewSong.sections.map(sec => (
                  <div key={sec.id} className="rounded bg-zinc-900 p-2">
                    {sec.lines.map((line, lineIdx) => (
                      <p key={lineIdx}>{line}</p>
                    ))}
                  </div>
                ))}
              </div>
              <div className="mt-3 flex gap-2 pt-2 border-t border-zinc-800">
                <Button variant="secondary" className="flex-1" onClick={() => onLoadIntoEditor(previewSong)}>
                  Editar / Associar Fundo
                </Button>
                <Button className="flex-1" disabled={isSaving} onClick={() => onSaveDirect(previewSong)}>
                  <Upload className="h-3.5 w-3.5" />
                  <span>Importar Direto</span>
                </Button>
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center py-12 text-zinc-500">
              Selecione um resultado à esquerda para visualizar a letra.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
