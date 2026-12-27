/**
 * @module slices/bible/ui/components/BibleBookGridSection
 * @description Grade filtrável dos 66 livros bíblicos com alternância `Siglas / Nomes` e agrupamento neutro AT/NT.
 */

import { Button } from '@ui/components/ui/button';
import { Label } from '@ui/components/ui/label';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Skeleton } from '@ui/components/ui/skeleton';
import { Surface } from '@ui/components/ui/surface';
import type { BibleBookSummary } from '../../contracts/bible-contracts';
import type { BibleBookDisplayMode, BibleTestamentFilter } from '../hooks/bible-studio-helpers';

/**
 * Propriedades da seção superior de livros do navegador 3 cliques.
 */
interface BibleBookGridSectionProps {
  books: BibleBookSummary[];
  activeBookNumber: number | null;
  testamentFilter: BibleTestamentFilter;
  displayMode: BibleBookDisplayMode;
  isLoadingBooks: boolean;
  onChangeTestament: (next: BibleTestamentFilter) => void;
  onChangeDisplayMode: (next: BibleBookDisplayMode) => void;
  onSelectBook: (book: BibleBookSummary) => void;
}

const TESTAMENT_OPTIONS: readonly { id: BibleTestamentFilter; label: string }[] = [
  { id: 'ALL', label: 'Todos' },
  { id: 'AT', label: 'AT' },
  { id: 'NT', label: 'NT' },
];

const DISPLAY_OPTIONS: readonly { id: BibleBookDisplayMode; label: string }[] = [
  { id: 'ABBREV', label: 'Siglas' },
  { id: 'NAME', label: 'Nomes' },
];

const SKELETON_BOOK_SLOTS = Array.from({ length: 18 }, (_, index) => index);

function BookButtonsGrid({
  books,
  activeBookNumber,
  displayMode,
  onSelectBook,
}: {
  books: BibleBookSummary[];
  activeBookNumber: number | null;
  displayMode: BibleBookDisplayMode;
  onSelectBook: (book: BibleBookSummary) => void;
}) {
  const isAbbrev = displayMode === 'ABBREV';
  const gridClass = isAbbrev ? 'grid grid-cols-6 gap-1' : 'grid grid-cols-2 gap-1';
  return (
    <div className={gridClass}>
      {books.map(book => (
        <Button
          key={book.number}
          size="sm"
          variant={activeBookNumber === book.number ? 'default' : 'ghost'}
          title={`${book.name} (${book.chaptersCount} cap.)`}
          onClick={() => onSelectBook(book)}
          className="min-w-0 justify-start"
        >
          <span className="truncate">{isAbbrev ? book.abbrev : book.name}</span>
        </Button>
      ))}
    </div>
  );
}

/**
 * Renderiza filtros AT/NT, alternância Siglas/Nomes e grade borderless dos 66 livros.
 */
export function BibleBookGridSection({
  books,
  activeBookNumber,
  testamentFilter,
  displayMode,
  isLoadingBooks,
  onChangeTestament,
  onChangeDisplayMode,
  onSelectBook,
}: BibleBookGridSectionProps) {
  const oldTestament = books.filter(book => book.number <= 39);
  const newTestament = books.filter(book => book.number >= 40);

  return (
    <div className="flex min-h-0 basis-3/5 flex-col gap-3">
      <div className="flex shrink-0 items-center justify-between gap-3">
        <SegmentedControl tone="recessed" layout="inline">
          {TESTAMENT_OPTIONS.map(option => (
            <SegmentedControlItem
              key={option.id}
              active={testamentFilter === option.id}
              onClick={() => onChangeTestament(option.id)}
            >
              {option.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>

        <SegmentedControl tone="recessed" layout="inline">
          {DISPLAY_OPTIONS.map(option => (
            <SegmentedControlItem
              key={option.id}
              active={displayMode === option.id}
              onClick={() => onChangeDisplayMode(option.id)}
            >
              {option.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-3 pr-2">
          {isLoadingBooks ? (
            <div className="grid grid-cols-6 gap-1">
              {SKELETON_BOOK_SLOTS.map(slot => (
                <Skeleton key={slot} className="h-6 w-full" />
              ))}
            </div>
          ) : testamentFilter === 'ALL' ? (
            <>
              <div className="flex shrink-0 flex-col gap-2">
                <Label size="2xs" tone="muted" uppercase>
                  Antigo Testamento
                </Label>
                <BookButtonsGrid
                  books={oldTestament}
                  activeBookNumber={activeBookNumber}
                  displayMode={displayMode}
                  onSelectBook={onSelectBook}
                />
              </div>
              <Surface border="top" padding="t-md" gap="sm" className="flex shrink-0 flex-col">
                <Label size="2xs" tone="muted" uppercase>
                  Novo Testamento
                </Label>
                <BookButtonsGrid
                  books={newTestament}
                  activeBookNumber={activeBookNumber}
                  displayMode={displayMode}
                  onSelectBook={onSelectBook}
                />
              </Surface>
            </>
          ) : (
            <BookButtonsGrid
              books={books}
              activeBookNumber={activeBookNumber}
              displayMode={displayMode}
              onSelectBook={onSelectBook}
            />
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
