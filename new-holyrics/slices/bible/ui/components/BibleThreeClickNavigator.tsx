/**
 * @module slices/bible/ui/components/BibleThreeClickNavigator
 * @description Navegador lateral em 3 cliques (Livros + Capítulos + Versículos com Shift+Clique X–Y).
 */

import { Button } from '@ui/components/ui/button';
import { Label } from '@ui/components/ui/label';
import { Surface } from '@ui/components/ui/surface';
import type { BibleBookSummary, BibleVerse } from '../../contracts/bible-contracts';
import type { BibleBookDisplayMode, BibleTestamentFilter } from '../hooks/bible-studio-helpers';
import { BibleBookGridSection } from './BibleBookGridSection';

/**
 * Propriedades do navegador 3 cliques da coluna direita do `BibleStudioModal`.
 */
interface BibleThreeClickNavigatorProps {
  books: BibleBookSummary[];
  activeBook: BibleBookSummary | null;
  activeChapter: number | null;
  verses: BibleVerse[];
  testamentFilter: BibleTestamentFilter;
  bookDisplayMode: BibleBookDisplayMode;
  isLoadingBooks: boolean;
  liveVerseNumber: number | null;
  isVerseInRange: (verseNumber: number) => boolean;
  onChangeTestament: (next: BibleTestamentFilter) => void;
  onChangeDisplayMode: (next: BibleBookDisplayMode) => void;
  onSelectBook: (book: BibleBookSummary) => void;
  onSelectChapter: (chapter: number) => void;
  onClickVerse: (verseNumber: number, isShiftKey: boolean) => void;
  onDoubleClickVerse: (verseIndex: number) => void;
}

/**
 * Renderiza a grade dos 66 livros e as grades lado a lado de capítulos e versículos.
 */
export function BibleThreeClickNavigator(props: BibleThreeClickNavigatorProps) {
  const { activeBook, activeChapter, verses, liveVerseNumber, isVerseInRange } = props;
  const chapters = activeBook
    ? Array.from({ length: Math.max(0, activeBook.chaptersCount) }, (_, index) => index + 1)
    : [];

  return (
    <Surface
      tone="base-subtle"
      border="left"
      padding="sm"
      gap="sm"
      overflow="hidden"
      className="flex h-full min-h-0 min-w-0 flex-col"
    >
      <BibleBookGridSection
        books={props.books}
        activeBookNumber={activeBook?.number ?? null}
        testamentFilter={props.testamentFilter}
        displayMode={props.bookDisplayMode}
        isLoadingBooks={props.isLoadingBooks}
        onChangeTestament={props.onChangeTestament}
        onChangeDisplayMode={props.onChangeDisplayMode}
        onSelectBook={props.onSelectBook}
      />

      <div className="grid min-h-0 basis-5/12 grid-cols-2 gap-2">
        <Surface
          tone="canvas"
          border="all"
          radius="md"
          padding="xs"
          gap="xs"
          overflow="hidden"
          className="flex min-h-0 flex-col"
        >
          <div className="flex shrink-0 items-center justify-between px-1">
            <Label size="2xs" tone="muted" uppercase>
              Capítulos ({chapters.length})
            </Label>
          </div>
          <div className="grid min-h-0 flex-1 grid-cols-5 content-start gap-1 overflow-y-auto pr-0.5">
            {chapters.map(chapter => (
              <Button
                key={chapter}
                size="xs"
                variant={activeChapter === chapter ? 'accent' : 'ghost'}
                onClick={() => props.onSelectChapter(chapter)}
                className="justify-center"
              >
                <span className="font-mono tabular-nums">{chapter}</span>
              </Button>
            ))}
          </div>
        </Surface>

        <Surface
          tone="canvas"
          border="all"
          radius="md"
          padding="xs"
          gap="xs"
          overflow="hidden"
          className="flex min-h-0 flex-col"
        >
          <div className="flex shrink-0 items-center justify-between px-1">
            <Label size="2xs" tone="muted" uppercase>
              Versículos ({verses.length})
            </Label>
          </div>
          <div className="grid min-h-0 flex-1 grid-cols-5 content-start gap-1 overflow-y-auto pr-0.5">
            {verses.map((verseItem, index) => {
              const isLive = liveVerseNumber === verseItem.verse;
              const isInRange = isVerseInRange(verseItem.verse);
              const variant = isLive ? 'positive' : isInRange ? 'accent-subtle' : 'ghost';
              return (
                <Button
                  key={verseItem.id}
                  size="xs"
                  variant={variant}
                  title={`v. ${verseItem.verse} (Shift+Clique seleciona intervalo)`}
                  onClick={event => props.onClickVerse(verseItem.verse, event.shiftKey)}
                  onDoubleClick={() => props.onDoubleClickVerse(index)}
                  className="justify-center"
                >
                  <span className="font-mono tabular-nums">{verseItem.verse}</span>
                </Button>
              );
            })}
          </div>
        </Surface>
      </div>
    </Surface>
  );
}
