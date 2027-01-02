/**
 * @module slices/bible/ui/components/BibleThreeClickNavigator
 * @description Navegador lateral em 3 cliques (Livros + Capítulos + Versículos com Shift+Clique X–Y).
 */

import { memo } from 'react';
import { Button } from '@ui/components/ui/button';
import { Label } from '@ui/components/ui/label';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { Surface } from '@ui/components/ui/surface';
import type { BibleBookSummary } from '../../../contracts/bible-contracts';
import type { BibleBookDisplayMode, BibleTestamentFilter } from '../../utils/bible-studio-helpers';
import { useBibleStudioContext } from '../../context/BibleStudioContext';
import { BibleBookGridSection } from './BibleBookGridSection';

interface ChapterListPanelProps {
  activeBookNumber: number | null;
  activeChapter: number | null;
  chaptersCount: number;
  onSelectChapter: (bookNumber: number, chapter: number) => void;
}

const ChapterListPanel = memo(function ChapterListPanel({
  activeBookNumber,
  activeChapter,
  chaptersCount,
  onSelectChapter,
}: ChapterListPanelProps) {
  const chapters = activeBookNumber ? Array.from({ length: Math.max(0, chaptersCount) }, (_, index) => index + 1) : [];

  return (
    <div className="flex min-h-0 min-w-0 flex-col gap-2">
      <div className="flex shrink-0 items-center justify-between">
        <Label size="2xs" tone="muted" uppercase>
          Capítulos ({chapters.length})
        </Label>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <div className="grid grid-cols-5 content-start gap-1 pr-2">
          {chapters.map(chapter => (
            <Button
              key={chapter}
              size="sm"
              variant={activeChapter === chapter ? 'subtle' : 'ghost'}
              onClick={() => {
                if (activeBookNumber !== null) onSelectChapter(activeBookNumber, chapter);
              }}
              className="justify-center"
            >
              <span className="font-mono tabular-nums">{String(chapter).padStart(2, '0')}</span>
            </Button>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
});

interface MemoizedBookGridProps {
  books: BibleBookSummary[];
  activeBookNumber: number | null;
  testamentFilter: BibleTestamentFilter;
  displayMode: BibleBookDisplayMode;
  isLoadingBooks: boolean;
  onChangeTestament: (next: BibleTestamentFilter) => void;
  onChangeDisplayMode: (next: BibleBookDisplayMode) => void;
  onSelectBook: (book: BibleBookSummary) => void;
}

const MemoizedBookGrid = memo(function MemoizedBookGrid(props: MemoizedBookGridProps) {
  return <BibleBookGridSection {...props} />;
});

/**
 * Renderiza a grade dos 66 livros e as grades lado a lado de capítulos e versículos.
 *
 * @returns Elemento JSX do navegador em três cliques.
 */
export function BibleThreeClickNavigator() {
  const { reading, navigator, actions } = useBibleStudioContext();
  const { activeBook, activeChapter, currentLookup, range, liveVerseNumber } = reading;
  const verses = currentLookup?.verses ?? [];

  return (
    <Surface tone="transparent" border="left" overflow="hidden" className="flex h-full min-h-0 min-w-0 flex-col">
      <div className="flex h-full min-h-0 min-w-0 flex-col gap-4 px-5 pt-3.5 pb-4">
        <MemoizedBookGrid
          books={navigator.filteredBooks}
          activeBookNumber={activeBook?.number ?? null}
          testamentFilter={navigator.testamentFilter}
          displayMode={navigator.bookDisplayMode}
          isLoadingBooks={navigator.isLoadingBooks}
          onChangeTestament={actions.setTestamentFilter}
          onChangeDisplayMode={actions.setBookDisplayMode}
          onSelectBook={book => void actions.openChapter(book.number, 1)}
        />

        <div className="grid min-h-0 basis-2/5 grid-cols-2 gap-4 pt-1">
          <ChapterListPanel
            activeBookNumber={activeBook?.number ?? null}
            activeChapter={activeChapter}
            chaptersCount={activeBook?.chaptersCount ?? 0}
            onSelectChapter={(bookNumber, chapter) => void actions.openChapter(bookNumber, chapter)}
          />

          <div className="flex min-h-0 min-w-0 flex-col gap-2">
            <div className="flex shrink-0 items-center justify-between">
              <Label size="2xs" tone="muted" uppercase>
                Versículos ({verses.length})
              </Label>
            </div>
            <ScrollArea className="min-h-0 flex-1">
              <div className="grid grid-cols-5 content-start gap-1 pr-2">
                {verses.map((verseItem, index) => {
                  const isLive = liveVerseNumber === verseItem.verse;
                  const isInRange = range.isVerseInRange(verseItem.verse);
                  const variant = isLive ? 'positive' : isInRange ? 'subtle' : 'ghost';
                  return (
                    <Button
                      key={verseItem.id}
                      size="sm"
                      variant={variant}
                      title={`v. ${verseItem.verse} (Shift+Clique seleciona intervalo)`}
                      onClick={event => actions.handleClickVerse(verseItem.verse, event.shiftKey)}
                      onDoubleClick={() => actions.handleProjectVerse(index)}
                      className="justify-center"
                    >
                      <span className="font-mono tabular-nums">{String(verseItem.verse).padStart(2, '0')}</span>
                    </Button>
                  );
                })}
              </div>
            </ScrollArea>
          </div>
        </div>
      </div>
    </Surface>
  );
}
