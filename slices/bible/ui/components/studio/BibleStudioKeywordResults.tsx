/**
 * @module slices/bible/ui/components/BibleStudioKeywordResults
 * @description Painel de resultados FTS5 da busca textual no `BibleStudioModal`.
 */

import { BookOpen, Plus } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { EmptyState } from '@ui/components/ui/empty-state';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { Skeleton } from '@ui/components/ui/skeleton';
import { Surface } from '@ui/components/ui/surface';
import type { BibleSearchResult } from '../../../contracts/bible-contracts';
import { writeBibleDragData } from '../../utils/verse-range-helpers';

/**
 * Propriedades da lista de resultados textuais (FTS5) no `BibleStudioModal`.
 */
interface BibleStudioKeywordResultsProps {
  results: BibleSearchResult[];
  isLoading: boolean;
  onSelectResult: (result: BibleSearchResult, projectImmediately: boolean) => void;
  onAddReferenceToLiturgy: (reference: string) => void;
  onClearSearch: () => void;
}

const LOADING_ROWS = [0, 1, 2, 3, 4, 5] as const;

/**
 * Exibe versículos encontrados por palavra-chave com ação de abertura, projeção rápida e adição ao Roteiro.
 */
export function BibleStudioKeywordResults({
  results,
  isLoading,
  onSelectResult,
  onAddReferenceToLiturgy,
  onClearSearch,
}: BibleStudioKeywordResultsProps) {
  return (
    <Surface tone="canvas" overflow="hidden" className="flex h-full min-h-0 min-w-0 flex-col">
      <Surface
        tone="base-subtle"
        border="bottom"
        padding="bar-sm"
        gap="sm"
        className="flex shrink-0 items-center justify-between"
      >
        <span className="text-xs font-semibold text-foreground">
          {results.length} {results.length === 1 ? 'resultado encontrado' : 'resultados encontrados'}
        </span>
        <Button size="xs" variant="ghost" onClick={onClearSearch}>
          Voltar ao capítulo
        </Button>
      </Surface>

      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-1.5 p-3">
          {isLoading && results.length === 0 ? (
            LOADING_ROWS.map(slot => <Skeleton key={slot} className="h-14 w-full" />)
          ) : results.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-6 w-6 text-subtle-foreground" />}
              title="Nenhum versículo encontrado"
              description="Tente uma referência (ex: Jó 3:1-10) ou outra palavra-chave."
              className="flex-1"
            />
          ) : (
            results.map(item => (
              <div key={item.id} className="group relative flex items-start">
                <Card
                  variant="default"
                  padding="sm"
                  interactive
                  draggable
                  onDragStart={event =>
                    writeBibleDragData(event.dataTransfer, {
                      reference: item.reference,
                      version: item.bibleId,
                    })
                  }
                  onClick={() => onSelectResult(item, false)}
                  onDoubleClick={() => onSelectResult(item, true)}
                  className="min-w-0 flex-1"
                >
                  <span className="flex min-w-0 flex-col gap-1 pr-8 text-left">
                    <Badge variant="secondary" size="xs">
                      {item.reference}
                    </Badge>
                    <span className="line-clamp-2 text-sm leading-relaxed text-foreground-soft">{item.text}</span>
                  </span>
                </Card>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  reveal="hover"
                  aria-label={`Adicionar ${item.reference} ao roteiro`}
                  title={`Adicionar ${item.reference} ao roteiro`}
                  onClick={event => {
                    event.stopPropagation();
                    onAddReferenceToLiturgy(item.reference);
                  }}
                  onDoubleClick={event => event.stopPropagation()}
                  className="absolute top-2 right-2 shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))
          )}
        </div>
      </ScrollArea>
    </Surface>
  );
}
