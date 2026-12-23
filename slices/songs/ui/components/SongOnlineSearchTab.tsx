/**
 * @module slices/songs/ui/components/SongOnlineSearchTab
 * @description Aba de busca online de letras sem API key (LRCLIB + Letras) com pré-visualização e importação direta.
 */

import { Search, Loader2, Upload } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { EmptyState } from '@ui/components/ui/empty-state';
import { SearchInput } from '@ui/components/ui/input';
import { Label } from '@ui/components/ui/label';
import { ListItem } from '@ui/components/ui/list-item';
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
 * Renderiza a busca online de letras com painel de resultados e pré-visualização completa.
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

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Surface
          tone="canvas-subtle"
          border="all"
          radius="xl"
          padding="sm"
          gap="xs"
          overflow="y-auto"
          className="flex max-h-90 flex-col"
        >
          <Label size="caption" tone="muted" uppercase className="mb-1">
            Resultados ({results.length})
          </Label>
          {results.length === 0 ? (
            <EmptyState title="Digite o nome da música acima para buscar online gratuitamente." />
          ) : (
            <div className="flex flex-col gap-1.5" role="list">
              {results.map(item => (
                <ListItem
                  key={item.id}
                  role="listitem"
                  variant="bordered"
                  size="sm"
                  onSelect={() => onSelectResult(item.id)}
                  trailing={
                    item.source ? (
                      <Badge variant="secondary" size="xs">
                        {item.source}
                      </Badge>
                    ) : undefined
                  }
                >
                  <div className="min-w-0 pr-2">
                    <p className="truncate font-semibold text-foreground">{item.title}</p>
                    <p className="truncate text-caption text-muted-foreground">{item.band}</p>
                  </div>
                </ListItem>
              ))}
            </div>
          )}
        </Surface>

        <Surface
          tone="canvas-subtle"
          border="all"
          radius="xl"
          padding="sm"
          className="flex max-h-90 flex-col justify-between"
        >
          {isFetchingLyrics ? (
            <div className="flex flex-1 items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : previewSong ? (
            <>
              <Surface border="bottom" padding="b-sm" className="mb-2">
                <h3 className="text-sm font-semibold text-foreground-strong">{previewSong.title}</h3>
                <p className="text-caption text-muted-foreground">{previewSong.artist}</p>
              </Surface>
              <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto pr-1 text-foreground-secondary">
                {previewSong.sections.map(sec => (
                  <Surface key={sec.id} tone="base" radius="sm" padding="sm">
                    {sec.lines.map((line, lineIdx) => (
                      <p key={lineIdx}>{line}</p>
                    ))}
                  </Surface>
                ))}
              </div>
              <Surface border="top" padding="t-sm" gap="sm" className="mt-3 flex">
                <Button variant="secondary" className="flex-1" onClick={() => onLoadIntoEditor(previewSong)}>
                  Editar / Associar Fundo
                </Button>
                <Button className="flex-1" disabled={isSaving} onClick={() => onSaveDirect(previewSong)}>
                  <Upload className="h-3.5 w-3.5" />
                  <span>Importar Direto</span>
                </Button>
              </Surface>
            </>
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
