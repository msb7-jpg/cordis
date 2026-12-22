/**
 * @module slices/bible/ui/components/BibleStudioSearchBar
 * @description Barra superior de busca inteligente do `BibleStudioModal` com chips de desambiguação e gatilho da Busca Rápida.
 */

import type { Ref } from 'react';
import { X, Zap } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { SearchInput } from '@ui/components/ui/input';
import { Kbd } from '@ui/components/ui/kbd';
import { Label } from '@ui/components/ui/label';
import { Surface } from '@ui/components/ui/surface';
import type { BibleBookSummary } from '../../contracts/bible-contracts';

/**
 * Propriedades da barra de busca unificada e desambiguação do `BibleStudioModal`.
 */
interface BibleStudioSearchBarProps {
  query: string;
  suggestedBooks: BibleBookSummary[];
  isAmbiguousBook: boolean;
  selectedBookNumber?: number;
  isFastLookupOpen: boolean;
  inputRef?: Ref<HTMLInputElement>;
  autoFocus?: boolean;
  onChangeQuery: (value: string) => void;
  onClearQuery: () => void;
  onPickBook: (book: BibleBookSummary) => void;
  onToggleFastLookup: () => void;
}

/**
 * Exibe o campo de busca inteligente (referências, intervalos, capítulos ou FTS5), botão Busca Rápida e chips de desambiguação.
 */
export function BibleStudioSearchBar({
  query,
  suggestedBooks,
  isAmbiguousBook,
  selectedBookNumber,
  isFastLookupOpen,
  inputRef,
  autoFocus,
  onChangeQuery,
  onClearQuery,
  onPickBook,
  onToggleFastLookup,
}: BibleStudioSearchBarProps) {
  const hasSearch = query.trim().length > 0;
  const showChips = hasSearch && suggestedBooks.length > 0;

  return (
    <Surface tone="base" border="bottom" padding="bar-md" gap="sm" className="flex shrink-0 flex-col">
      <div className="flex items-center gap-2">
        <SearchInput
          ref={inputRef}
          autoFocus={autoFocus}
          size="default"
          containerClassName="min-w-0 flex-1"
          placeholder="Ex: Jó 3:1-10, Jo 3 16, Salmos 23 ou palavra-chave..."
          aria-label="Buscar livro, referência ou palavra na Bíblia"
          value={query}
          onChange={event => onChangeQuery(event.target.value)}
          trailing={
            hasSearch ? (
              <Button variant="ghost" size="icon-xs" aria-label="Limpar busca" onClick={onClearQuery}>
                <X className="h-3.5 w-3.5" />
              </Button>
            ) : undefined
          }
        />

        <Button
          variant={isFastLookupOpen ? 'subtle' : 'secondary'}
          size="default"
          onClick={onToggleFastLookup}
          title="Abrir Busca Rápida em 3 passos (Ctrl+B)"
          className="shrink-0"
        >
          <Zap className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
          <span>Busca Rápida</span>
          <Kbd variant="recessed" size="xs">
            Ctrl+B
          </Kbd>
        </Button>
      </div>

      {showChips && (
        <div className="flex flex-wrap items-center gap-1.5">
          <Label size="caption" tone={isAmbiguousBook ? 'default' : 'muted'}>
            {isAmbiguousBook ? 'Qual livro?' : 'Livro:'}
          </Label>
          {suggestedBooks.map(book => {
            const isSelected = selectedBookNumber === book.number && !isAmbiguousBook;
            return (
              <Button
                key={book.number}
                size="xs"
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
    </Surface>
  );
}
