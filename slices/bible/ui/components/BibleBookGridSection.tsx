/**
 * @module slices/bible/ui/components/BibleBookGridSection
 * @description Grade contínua dos 66 livros bíblicos com tom alternado por botão de categoria (estilo Holyrics, sem faixas vazias).
 */

import { Button } from '@ui/components/ui/button';
import { Label } from '@ui/components/ui/label';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Skeleton } from '@ui/components/ui/skeleton';
import { Surface } from '@ui/components/ui/surface';
import type { BibleBookSummary } from '../../contracts/bible-contracts';
import {
  BIBLE_BOOK_CATEGORIES,
  type BibleBookDisplayMode,
  type BibleTestamentFilter,
} from '../hooks/bible-studio-helpers';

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

function resolveBookCategory(bookNumber: number) {
  const index = BIBLE_BOOK_CATEGORIES.findIndex(cat => bookNumber >= cat.minBook && bookNumber <= cat.maxBook);
  return { index: Math.max(0, index), label: BIBLE_BOOK_CATEGORIES[index]?.label ?? '' };
}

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
      {books.map(book => {
        const category = resolveBookCategory(book.number);
        const isAlt = category.index % 2 === 0;
        const variant = activeBookNumber === book.number ? 'default' : isAlt ? 'subtle' : 'ghost';
        return (
          <Button
            key={book.number}
            size="sm"
            variant={variant}
            title={`${book.name} · ${category.label} (${book.chaptersCount} cap.)`}
            onClick={() => onSelectBook(book)}
            className={isAbbrev ? 'min-w-0 justify-center' : 'min-w-0 justify-start'}
          >
            <span className="truncate">{isAbbrev ? book.abbrev : book.name}</span>
          </Button>
        );
      })}
    </div>
  );
}

/**
 * Renderiza filtros AT/NT, alternância Siglas/Nomes e grade contínua dos 66 livros com tom alternado por botão.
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
  const showOld = testamentFilter === 'ALL' || testamentFilter === 'AT';
  const showNew = testamentFilter === 'ALL' || testamentFilter === 'NT';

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
          ) : (
            <>
              {showOld && (
                <div className="flex flex-col gap-1.5">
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
              )}
              {showNew && (
                <Surface
                  border={showOld ? 'top' : 'none'}
                  padding={showOld ? 't-md' : 'none'}
                  gap="xs"
                  className="flex shrink-0 flex-col"
                >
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
              )}
            </>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
