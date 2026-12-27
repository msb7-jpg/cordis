/**
 * @module slices/bible/ui/components/BibleBookGridSection
 * @description Grade filtrável dos 66 livros bíblicos com alternância `Siglas / Nomes` e faixas alternadas por categoria literária.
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
          className={isAbbrev ? 'min-w-0 justify-center' : 'min-w-0 justify-start'}
        >
          <span className="truncate">{isAbbrev ? book.abbrev : book.name}</span>
        </Button>
      ))}
    </div>
  );
}

function CategorizedBookGroups({
  books,
  testament,
  activeBookNumber,
  displayMode,
  onSelectBook,
}: {
  books: BibleBookSummary[];
  testament: 'AT' | 'NT';
  activeBookNumber: number | null;
  displayMode: BibleBookDisplayMode;
  onSelectBook: (book: BibleBookSummary) => void;
}) {
  const categories = BIBLE_BOOK_CATEGORIES.filter(cat => cat.testament === testament);
  return (
    <div className="flex flex-col gap-1">
      {categories.map((category, index) => {
        const groupBooks = books.filter(book => book.number >= category.minBook && book.number <= category.maxBook);
        if (groupBooks.length === 0) return null;
        return (
          <Surface
            key={category.label}
            tone={index % 2 === 0 ? 'elevated' : 'transparent'}
            radius="lg"
            padding="xs"
            title={category.label}
          >
            <BookButtonsGrid
              books={groupBooks}
              activeBookNumber={activeBookNumber}
              displayMode={displayMode}
              onSelectBook={onSelectBook}
            />
          </Surface>
        );
      })}
    </div>
  );
}

/**
 * Renderiza filtros AT/NT, alternância Siglas/Nomes e grade dos 66 livros agrupados por faixas alternadas.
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
                  <CategorizedBookGroups
                    books={books}
                    testament="AT"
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
                  <CategorizedBookGroups
                    books={books}
                    testament="NT"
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
