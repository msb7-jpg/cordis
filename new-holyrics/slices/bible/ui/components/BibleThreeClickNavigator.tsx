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
      padding="lg"
      gap="lg"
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

      <Surface border="top" padding="t-md" gap="md" className="grid min-h-0 basis-2/5 grid-cols-2">
        <div className="flex min-h-0 min-w-0 flex-col gap-2">
          <div className="flex shrink-0 items-center justify-between">
            <Label size="2xs" tone="muted" uppercase>
              Capítulos ({chapters.length})
            </Label>
          </div>
          <div className="grid min-h-0 flex-1 grid-cols-5 content-start gap-1 overflow-y-auto pr-1">
            {chapters.map(chapter => (
              <Button
                key={chapter}
                size="sm"
                variant={activeChapter === chapter ? 'default' : 'ghost'}
                onClick={() => props.onSelectChapter(chapter)}
                className="justify-start"
              >
                <span className="font-mono tabular-nums">{chapter}</span>
              </Button>
            ))}
          </div>
        </div>

        <Surface border="left" padding="pl-md" gap="sm" className="flex min-h-0 min-w-0 flex-col">
          <div className="flex shrink-0 items-center justify-between">
            <Label size="2xs" tone="muted" uppercase>
              Versículos ({verses.length})
            </Label>
          </div>
          <div className="grid min-h-0 flex-1 grid-cols-5 content-start gap-1 overflow-y-auto pr-1">
            {verses.map((verseItem, index) => {
              const isLive = liveVerseNumber === verseItem.verse;
              const isInRange = isVerseInRange(verseItem.verse);
              const variant = isLive ? 'positive' : isInRange ? 'subtle' : 'ghost';
              return (
                <Button
                  key={verseItem.id}
                  size="sm"
                  variant={variant}
                  title={`v. ${verseItem.verse} (Shift+Clique seleciona intervalo)`}
                  onClick={event => props.onClickVerse(verseItem.verse, event.shiftKey)}
                  onDoubleClick={() => props.onDoubleClickVerse(index)}
                  className="justify-start"
                >
                  <span className="font-mono tabular-nums">{verseItem.verse}</span>
                </Button>
              );
            })}
          </div>
        </Surface>
      </Surface>
    </Surface>
  );
}
