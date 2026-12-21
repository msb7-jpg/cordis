/**
 * @module slices/bible/ui/components/BibleBookGridSection
 * @description Grade filtrável dos 66 livros bíblicos com alternância `Siglas / Nomes` e agrupamento neutro AT/NT.
 */

import { Button } from '@ui/components/ui/button';
import { Label } from '@ui/components/ui/label';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Skeleton } from '@ui/components/ui/skeleton';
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
  const gridClass = displayMode === 'ABBREV' ? 'grid grid-cols-6 gap-1' : 'grid grid-cols-2 gap-1';
  return (
    <div className={gridClass}>
      {books.map(book => (
        <Button
          key={book.number}
          size="xs"
          variant={activeBookNumber === book.number ? 'accent' : 'secondary'}
          title={`${book.name} (${book.chaptersCount} cap.)`}
          onClick={() => onSelectBook(book)}
          className="min-w-0 justify-center"
        >
          <span className="truncate">{displayMode === 'ABBREV' ? book.abbrev : book.name}</span>
        </Button>
      ))}
    </div>
  );
}

/**
 * Renderiza filtros AT/NT, alternância Siglas/Nomes e grade responsiva dos 66 livros.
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
    <div className="flex min-h-0 basis-7/12 flex-col gap-2">
      <div className="flex shrink-0 items-center justify-between gap-2">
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

      <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto pr-0.5">
        {isLoadingBooks ? (
          <div className="grid grid-cols-6 gap-1">
            {SKELETON_BOOK_SLOTS.map(slot => (
              <Skeleton key={slot} className="h-6 w-full" />
            ))}
          </div>
        ) : testamentFilter === 'ALL' ? (
          <>
            <div className="flex flex-col gap-1">
              <Label size="2xs" tone="subtle" uppercase>
                Antigo Testamento
              </Label>
              <BookButtonsGrid
                books={oldTestament}
                activeBookNumber={activeBookNumber}
                displayMode={displayMode}
                onSelectBook={onSelectBook}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label size="2xs" tone="subtle" uppercase>
                Novo Testamento
              </Label>
              <BookButtonsGrid
                books={newTestament}
                activeBookNumber={activeBookNumber}
                displayMode={displayMode}
                onSelectBook={onSelectBook}
              />
            </div>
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
    </div>
  );
}
