/**
 * @module slices/bible/ui/components/BibleBookChapterBrowser
 * @description Navegador em 3 cliques (AT/NT → Livro → Capítulo) inspirado no `BibleMain` do Holyrics legado.
 */

import { ChevronLeft } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { SegmentedControl, SegmentedControlItem } from '@ui/components/ui/segmented-control';
import { Skeleton } from '@ui/components/ui/skeleton';
import type { BibleBookSummary } from '../../contracts/bible-contracts';
import type { TestamentFilter } from '../hooks/useBibleExplorer';

/**
 * Propriedades do navegador guiado de livros e capítulos bíblicos.
 */
interface BibleBookChapterBrowserProps {
  books: BibleBookSummary[];
  selectedBook: BibleBookSummary | null;
  testamentFilter: TestamentFilter;
  isLoadingBooks: boolean;
  isMobile: boolean;
  onChangeTestament: (next: TestamentFilter) => void;
  onSelectBook: (book: BibleBookSummary) => void;
  onBackToBooks: () => void;
  onOpenChapter: (book: BibleBookSummary, chapter: number, projectFirst: boolean) => void;
}

const TESTAMENT_OPTIONS: readonly { id: TestamentFilter; label: string }[] = [
  { id: 'ALL', label: 'Todos' },
  { id: 'AT', label: 'AT' },
  { id: 'NT', label: 'NT' },
];

/**
 * Exibe grade filtrável de livros bíblicos e grade numérica de capítulos.
 */
export function BibleBookChapterBrowser({
  books,
  selectedBook,
  testamentFilter,
  isLoadingBooks,
  isMobile,
  onChangeTestament,
  onSelectBook,
  onBackToBooks,
  onOpenChapter,
}: BibleBookChapterBrowserProps) {
  if (isLoadingBooks) {
    return (
      <div className="grid grid-cols-3 gap-1.5">
        {Array.from({ length: 9 }).map((_, idx) => (
          <Skeleton key={idx} className="h-7 w-full" />
        ))}
      </div>
    );
  }

  if (selectedBook) {
    const chapters = Array.from({ length: Math.max(0, selectedBook.chaptersCount) }, (_, idx) => idx + 1);
    return (
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size={isMobile ? 'touch' : 'xs'} onClick={onBackToBooks}>
            <ChevronLeft className={isMobile ? 'h-4 w-4' : 'h-3 w-3'} />
            <span>Livros</span>
          </Button>
          <span className="truncate text-xs font-semibold text-foreground">{selectedBook.name}</span>
        </div>
        <div className={isMobile ? 'grid grid-cols-5 gap-1.5' : 'grid grid-cols-6 gap-1 sm:grid-cols-8'}>
          {chapters.map(chapter => (
            <Button
              key={chapter}
              variant="secondary"
              size={isMobile ? 'touch' : 'xs'}
              onClick={() => onOpenChapter(selectedBook, chapter, isMobile)}
            >
              {chapter}
            </Button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <SegmentedControl tone="recessed" layout="grid" columns={3}>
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
      <div
        className={
          isMobile
            ? 'grid max-h-72 grid-cols-2 gap-1.5 overflow-y-auto pr-0.5'
            : 'grid max-h-56 grid-cols-2 gap-1 overflow-y-auto pr-0.5 sm:grid-cols-3'
        }
      >
        {books.map(book => (
          <Button
            key={book.number}
            variant="secondary"
            size={isMobile ? 'touch' : 'xs'}
            onClick={() => onSelectBook(book)}
          >
            <span className="truncate">{book.name}</span>
          </Button>
        ))}
      </div>
    </div>
  );
}
