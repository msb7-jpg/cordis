/**
 * @module slices/songs/ui/components/SongOnlineSearchTab
 * @description Aba de busca online de letras (layout flat sem cards aninhados e ScrollArea ocupando toda a altura do modal).
 */

import { Search, Loader2, Upload } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { EmptyState } from '@ui/components/ui/empty-state';
import { SearchInput } from '@ui/components/ui/input';
import { Label } from '@ui/components/ui/label';
import { ListItem } from '@ui/components/ui/list-item';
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
 * Renderiza a busca online de letras com lista flat e pré-visualização full-height sem caixas aninhadas.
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
    <div className="flex h-full min-h-0 flex-1 flex-col gap-3">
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

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex min-h-0 flex-col gap-2">
          <Label size="caption" tone="muted" uppercase className="shrink-0">
            Resultados ({results.length})
          </Label>
          {results.length === 0 ? (
            <EmptyState
              size="lg"
              title="Digite o nome da música acima para buscar online gratuitamente."
              className="flex-1"
            />
          ) : (
            <ScrollArea className="h-full min-h-0 flex-1">
              <div className="flex flex-col divide-y divide-border-subtle pr-2" role="list">
                {results.map(item => (
                  <ListItem
                    key={item.id}
                    role="listitem"
                    variant="default"
                    size="md"
                    active={previewSong?.title === item.title && previewSong?.artist === item.band}
                    onSelect={() => onSelectResult(item.id)}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground">{item.title}</p>
                      <p className="truncate text-caption text-muted-foreground">{item.band}</p>
                    </div>
                  </ListItem>
                ))}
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
                <h3 className="text-sm font-semibold text-foreground-strong">{previewSong.title}</h3>
                <p className="text-caption text-muted-foreground">{previewSong.artist}</p>
              </Surface>
              <ScrollArea className="h-full min-h-0 flex-1">
                <div className="flex flex-col gap-4 pr-2 text-xs leading-relaxed text-foreground-secondary">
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
