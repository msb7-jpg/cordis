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
import { Separator } from '@ui/components/ui/separator';
import { Surface } from '@ui/components/ui/surface';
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
    <div className="flex h-full min-h-0 flex-1 flex-col gap-4">
      <form onSubmit={onSearch} className="flex shrink-0 gap-2">
        <SearchInput
          containerClassName="flex-1"
          value={query}
          onChange={event => onChangeQuery(event.target.value)}
          placeholder="Buscar música ou artista na internet (ex: Porque Ele Vive, Bondade de Deus)..."
        />
        <Button type="submit" disabled={isSearching || !query.trim()}>
          {isSearching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
          <span>Buscar</span>
        </Button>
      </form>

      <Separator />

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="flex min-h-0 flex-col gap-2.5">
          <div className="shrink-0 px-2">
            <Label size="caption" tone="muted" uppercase>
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
              <div className="flex flex-col gap-1.5 px-1 pb-2 pr-3" role="list">
                {results.map(item => {
                  const isSelected = previewSong?.title === item.title && previewSong?.artist === item.band;
                  return (
                    <Card
                      key={item.id}
                      role="listitem"
                      variant={isSelected ? 'muted' : 'ghost'}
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

        <Surface border="left" padding="pl-md" className="flex min-h-0 flex-col">
          {isFetchingLyrics ? (
            <div className="flex flex-1 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : previewSong ? (
            <div className="flex min-h-0 flex-1 flex-col gap-3">
              <Surface border="bottom" padding="b-sm" className="shrink-0">
                <div className="px-1">
                  <h3 className="text-sm font-semibold text-foreground-strong">{previewSong.title}</h3>
                  <p className="text-caption text-muted-foreground">{previewSong.artist}</p>
                </div>
              </Surface>
              <ScrollArea className="h-full min-h-0 flex-1">
                <div className="flex flex-col gap-4 px-1 pb-2 pr-3 text-xs leading-relaxed text-foreground-secondary">
                  {previewSong.sections.map(sec => (
                    <div key={sec.id} className="flex flex-col gap-0.5">
                      {sec.lines.map((line, lineIdx) => (
                        <p key={lineIdx}>{line}</p>
                      ))}
                    </div>
                  ))}
                </div>
              </ScrollArea>
              <Surface border="top" padding="t-sm" gap="sm" className="flex shrink-0">
                <Button variant="secondary" className="flex-1" onClick={() => onLoadIntoEditor(previewSong)}>
                  Editar / Associar Fundo
                </Button>
                <Button className="flex-1" disabled={isSaving} onClick={() => onSaveDirect(previewSong)}>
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
