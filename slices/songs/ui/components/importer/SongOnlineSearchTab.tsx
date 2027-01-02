/**
 * @module slices/songs/ui/components/SongOnlineSearchTab
 * @description Aba de busca online de letras alinhada ao padrão de `SongSearchList` (ghost rows, sem divisores, ScrollArea full-height).
 */

import { Search, Loader2, Upload } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { EmptyState } from '@ui/components/ui/empty-state';
import { SearchInput } from '@ui/components/ui/input';
import { Label } from '@ui/components/ui/label';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { Surface } from '@ui/components/ui/surface';
import type { Song } from '../../../contracts/song-contracts';
import type { OnlineSearchResult } from '../../utils/song-importer-helpers';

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
 * Renderiza a busca online de letras com o mesmo ritmo visual de `SongSearchList` e sem caixas aninhadas.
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
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <Surface tone="transparent" border="bottom" className="shrink-0">
        <form onSubmit={onSearch} className="flex items-center gap-2.5 px-5 py-3">
          <SearchInput
            containerClassName="min-w-0 flex-1"
            value={query}
            onChange={event => onChangeQuery(event.target.value)}
            placeholder="Buscar música ou artista na internet (ex: Porque Ele Vive, Bondade de Deus)..."
          />
          <Button type="submit" size="default" disabled={isSearching || !query.trim()}>
            {isSearching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
            <span>Buscar</span>
          </Button>
        </form>
      </Surface>

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
        <div className="flex min-h-0 flex-col gap-2.5 pt-3 lg:col-span-5">
          <div className="shrink-0 px-5">
            <Label size="2xs" tone="muted" uppercase>
              Resultados ({results.length})
            </Label>
          </div>
          {results.length === 0 ? (
            <EmptyState
              size="lg"
              title="Digite o nome da música acima para buscar online gratuitamente."
              className="flex-1"
            />
          ) : (
            <ScrollArea className="h-full min-h-0 flex-1">
              <div className="flex flex-col gap-1 px-3 pb-4" role="list">
                {results.map(item => {
                  const isSelected = previewSong?.title === item.title && previewSong?.artist === item.band;
                  return (
                    <Card
                      key={item.id}
                      role="listitem"
                      variant={isSelected ? 'active' : 'ghost'}
                      padding="sm"
                      gap="2xs"
                      interactive
                      onClick={() => onSelectResult(item.id)}
                      className="flex flex-col"
                    >
                      <span className="truncate text-xs font-medium text-foreground">{item.title}</span>
                      <span className="truncate text-caption text-muted-foreground">{item.band}</span>
                    </Card>
                  );
                })}
              </div>
            </ScrollArea>
          )}
        </div>

        <Surface tone="well" border="left" className="flex min-h-0 flex-col lg:col-span-7">
          {isFetchingLyrics ? (
            <div className="flex flex-1 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : previewSong ? (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="shrink-0 px-5 pt-3.5 pb-2">
                <h3 className="truncate text-sm font-semibold tracking-tight text-foreground-strong">
                  {previewSong.title}
                </h3>
                <p className="truncate text-caption text-muted-foreground">{previewSong.artist}</p>
              </div>
              <ScrollArea className="h-full min-h-0 flex-1">
                <div className="flex flex-col gap-4 px-5 pt-2 pb-4 text-xs leading-relaxed text-foreground-secondary">
                  {previewSong.sections.map(sec => (
                    <div key={sec.id} className="flex flex-col gap-0.5">
                      {sec.lines.map((line, lineIdx) => (
                        <p key={lineIdx}>{line}</p>
                      ))}
                    </div>
                  ))}
                </div>
              </ScrollArea>
              <Surface border="top" padding="bar-lg" gap="sm" className="flex shrink-0 items-center justify-end">
                <Button variant="ghost" size="sm" onClick={() => onLoadIntoEditor(previewSong)}>
                  Editar / Associar Fundo
                </Button>
                <Button size="sm" disabled={isSaving} onClick={() => onSaveDirect(previewSong)}>
                  <Upload className="h-3.5 w-3.5" />
                  <span>Importar Direto</span>
                </Button>
              </Surface>
            </div>
          ) : (
            <EmptyState
              size="lg"
              title="Selecione um resultado à esquerda para visualizar a letra."
              className="flex-1"
            />
          )}
        </Surface>
      </div>
    </div>
  );
}
