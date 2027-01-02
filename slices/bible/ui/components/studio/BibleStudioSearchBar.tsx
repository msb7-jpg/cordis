/**
 * @module slices/bible/ui/components/BibleStudioSearchBar
 * @description Barra superior de busca inteligente do `BibleStudioModal` com chips de desambiguação.
 */

import type { ReactNode, Ref } from 'react';
import { X } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { SearchInput } from '@ui/components/ui/input';
import { Label } from '@ui/components/ui/label';
import { Surface } from '@ui/components/ui/surface';
import type { BibleBookSummary } from '../../../contracts/bible-contracts';

/**
 * Propriedades da barra de busca unificada e desambiguação do `BibleStudioModal`.
 */
interface BibleStudioSearchBarProps {
  query: string;
  suggestedBooks: BibleBookSummary[];
  isAmbiguousBook: boolean;
  selectedBookNumber?: number;
  trailingControls?: ReactNode;
  inputRef?: Ref<HTMLInputElement>;
  autoFocus?: boolean;
  onChangeQuery: (value: string) => void;
  onClearQuery: () => void;
  onPickBook: (book: BibleBookSummary) => void;
}

/**
 * Exibe o campo de busca inteligente (referências, intervalos, capítulos ou FTS5) e chips de desambiguação.
 */
export function BibleStudioSearchBar({
  query,
  suggestedBooks,
  isAmbiguousBook,
  selectedBookNumber,
  trailingControls,
  inputRef,
  autoFocus,
  onChangeQuery,
  onClearQuery,
  onPickBook,
}: BibleStudioSearchBarProps) {
  const hasSearch = query.trim().length > 0;
  const showChips = hasSearch && suggestedBooks.length > 0;

  return (
    <Surface tone="transparent" border="bottom" className="shrink-0">
      <div className="flex flex-col gap-2 px-5 py-3">
        <div className="flex items-center gap-2.5">
          <SearchInput
            ref={inputRef}
            autoFocus={autoFocus}
            size="default"
            containerClassName="min-w-0 flex-1"
            placeholder="Bíblia Sagrada — ex: Jó 3:1-10, Jo 3 16, Salmos 23 ou palavra-chave..."
            aria-label="Buscar livro, referência ou palavra na Bíblia"
            value={query}
            onChange={event => onChangeQuery(event.target.value)}
            trailing={
              hasSearch ? (
                <Button variant="ghost" size="icon-sm" aria-label="Limpar busca" onClick={onClearQuery}>
                  <X className="h-3.5 w-3.5" />
                </Button>
              ) : undefined
            }
          />
          {trailingControls && <div className="flex shrink-0 items-center gap-1.5">{trailingControls}</div>}
        </div>

        {showChips && (
          <div className="flex flex-wrap items-center gap-2">
            <Label size="caption" tone={isAmbiguousBook ? 'default' : 'muted'}>
              {isAmbiguousBook ? 'Qual livro?' : 'Livro:'}
            </Label>
            {suggestedBooks.map(book => {
              const isSelected = selectedBookNumber === book.number && !isAmbiguousBook;
              return (
                <Button
                  key={book.number}
                  size="sm"
                  variant={isSelected ? 'subtle' : 'outline'}
                  onClick={() => onPickBook(book)}
                  title={`${book.name} (${book.chaptersCount} capítulos)`}
                >
                  <span>{book.name}</span>
                </Button>
              );
            })}
          </div>
        )}
      </div>
    </Surface>
  );
}
