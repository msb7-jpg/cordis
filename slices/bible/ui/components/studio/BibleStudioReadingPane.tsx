/**
 * @module slices/bible/ui/components/BibleStudioReadingPane
 * @description Coluna esquerda de leitura, seleção de intervalo X–Y e projeção do `BibleStudioModal`.
 */

import { BookOpen } from '@ui/components/ui/icons';
import { FrozenIndicatorIcon } from '@slices/navigation/ui/components/live-strip/FrozenIndicatorIcon';
import { useFrozenSnapshot } from '@slices/navigation/ui/store/frozen-snapshot-store';
import { Card } from '@ui/components/ui/card';
import { EmptyState } from '@ui/components/ui/empty-state';
import { SlidingHighlight, SlidingHighlightScope } from '@ui/components/ui/motion/SlidingHighlight';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { Skeleton } from '@ui/components/ui/skeleton';
import { Surface } from '@ui/components/ui/surface';
import { useBibleStudioContext } from '../../context/BibleStudioContext';
import { useScrollToSelectedVerse } from '../../hooks/useScrollToSelectedVerse';
import { resolveBibleDragReference, writeBibleDragData } from '../../utils/verse-range-helpers';
import { BibleStudioChapterToolbar } from './BibleStudioChapterToolbar';
import { BibleStudioKeywordResults } from './BibleStudioKeywordResults';

const LOADING_ROWS = [0, 1, 2, 3, 4, 5] as const;

/**
 * Exibe resultados FTS5 quando há busca textual ou o capítulo completo com barra `De–Até`, `Projetar` e `+ Roteiro`.
 *
 * @returns Elemento JSX do painel de leitura.
 */
function isChapterFrozen(
  lookup: { reference: string } | null | undefined,
  frozenSnapshot: ReturnType<typeof useFrozenSnapshot>,
): boolean {
  if (!lookup || frozenSnapshot?.mode !== 'BIBLE') return false;
  return (
    frozenSnapshot.title === lookup.reference ||
    frozenSnapshot.reference === lookup.reference ||
    frozenSnapshot.reference.startsWith(`${lookup.reference} `)
  );
}

/**
 * Renderiza o painel direito do modal bíblico (resultados por palavra-chave ou lista contínua de versículos).
 *
 * @returns Elemento JSX do painel de leitura.
 */
export function BibleStudioReadingPane() {
  const { reading, actions } = useBibleStudioContext();
  const {
    currentLookup: lookup,
    hasKeywordSearch,
    isLoadingChapter,
    range,
    liveVerseNumber,
    activeBook,
    feedbackMessage,
    suggestedVerses,
    isLoadingSuggest,
  } = reading;
  const selectedRange = range.selectedRange;

  const chapterKey = lookup ? `${lookup.version}:${lookup.book}:${lookup.chapter}` : '';
  const scrollContainerRef = useScrollToSelectedVerse(liveVerseNumber ?? selectedRange?.start ?? null, chapterKey);
  const frozenSnapshot = useFrozenSnapshot();
  const isFrozenChapter = isChapterFrozen(lookup, frozenSnapshot);
  const secondaryByVerse = new Map((lookup?.secondaryVerses ?? []).map(secondary => [secondary.verse, secondary]));
  if (hasKeywordSearch) {
    return (
      <BibleStudioKeywordResults
        results={suggestedVerses}
        isLoading={isLoadingSuggest}
        onSelectResult={actions.handleSelectKeywordResult}
        onAddReferenceToLiturgy={actions.handleAddReferenceToLiturgy}
        onClearSearch={actions.clearSearch}
      />
    );
  }

  return (
    <Surface tone="well" overflow="hidden" className="flex h-full min-h-0 min-w-0 flex-col">
      <BibleStudioChapterToolbar
        lookup={lookup}
        activeBook={activeBook}
        selectedRange={selectedRange}
        liveVerseNumber={liveVerseNumber}
        feedbackMessage={feedbackMessage}
        onStepChapter={actions.handleStepChapter}
        onStepVerse={delta => actions.handleStepVerse(delta, false)}
        onSetRange={range.setRange}
        onClearRange={range.clearRange}
      />

      <ScrollArea className="min-h-0 flex-1">
        <div ref={scrollContainerRef} className="flex flex-col gap-1 px-3 py-2.5">
          {isLoadingChapter && !lookup ? (
            LOADING_ROWS.map(slot => <Skeleton key={slot} className="h-12 w-full" />)
          ) : !lookup || lookup.verses.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-6 w-6 text-subtle-foreground" />}
              title="Nenhum capítulo selecionado"
              description="Escolha um livro e capítulo à direita ou pesquise acima."
              className="flex-1"
            />
          ) : (
            <SlidingHighlightScope scopeId="bible-studio-reading">
              {lookup.verses.map((verseItem, index) => {
                const isLive = liveVerseNumber === verseItem.verse;
                const isInRange = Boolean(
                  selectedRange && verseItem.verse >= selectedRange.start && verseItem.verse <= selectedRange.end,
                );
                const secondaryVerse = secondaryByVerse.get(verseItem.verse);
                const cardVariant = isLive ? 'ghost' : isInRange ? 'muted' : 'ghost';
                const maxVerse = lookup.verses[lookup.verses.length - 1]?.verse ?? lookup.verses.length;
                return (
                  <Card
                    key={verseItem.id}
                    variant={cardVariant}
                    padding="sm"
                    gap="sm"
                    interactive
                    draggable
                    data-verse-number={verseItem.verse}
                    onDragStart={event => {
                      const dragRef = resolveBibleDragReference(
                        lookup.book,
                        lookup.chapter,
                        verseItem.verse,
                        selectedRange,
                        maxVerse,
                      );
                      writeBibleDragData(event.dataTransfer, {
                        reference: dragRef,
                        version: lookup.version,
                        dualVersion: lookup.dualVersion || undefined,
                      });
                    }}
                    onClick={event => actions.handleClickVerse(verseItem.verse, event.shiftKey)}
                    onDoubleClick={() => actions.handleProjectVerse(index)}
                    className="group relative flex items-start"
                  >
                    <SlidingHighlight active={isLive} tone="positive" radius="xl" />
                    <span className="relative z-10 flex min-w-0 flex-1 items-start gap-3 text-left">
                      <span className="w-6 shrink-0 pt-0.5 font-mono text-xs tabular-nums text-subtle-foreground">
                        {String(verseItem.verse).padStart(2, '0')}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <span
                          className={
                            isLive
                              ? 'text-sm leading-7 text-foreground-strong'
                              : liveVerseNumber !== null
                                ? 'text-sm leading-7 text-foreground-soft/75 transition-colors group-hover:text-foreground'
                                : 'text-sm leading-7 text-foreground'
                          }
                        >
                          {verseItem.text}
                        </span>
                        {secondaryVerse && (
                          <Surface border="top" padding="t-sm">
                            <span className="text-sm leading-relaxed text-warning-soft">
                              [{lookup.dualVersion}] {secondaryVerse.text}
                            </span>
                          </Surface>
                        )}
                      </span>
                      {isFrozenChapter && frozenSnapshot?.slideIndex === index && (
                        <FrozenIndicatorIcon className="mt-1" />
                      )}
                    </span>
                  </Card>
                );
              })}
            </SlidingHighlightScope>
          )}
        </div>
      </ScrollArea>
    </Surface>
  );
}
