/**
 * @module slices/bible/ui/components/BibleStudioReadingPane
 * @description Coluna esquerda de leitura, seleção de intervalo X–Y e projeção do `BibleStudioModal`.
 */

import { BookOpen, Plus } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { EmptyState } from '@ui/components/ui/empty-state';
import { Skeleton } from '@ui/components/ui/skeleton';
import { Surface } from '@ui/components/ui/surface';
import { useBibleStudioContext } from '../context/BibleStudioContext';
import { useScrollToSelectedVerse } from '../hooks/useScrollToSelectedVerse';
import { BibleStudioChapterToolbar } from './BibleStudioChapterToolbar';
import { BibleStudioKeywordResults } from './BibleStudioKeywordResults';

/**
 * Propriedades do painel esquerdo de leitura e resultados do `BibleStudioModal`.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
interface BibleStudioReadingPaneProps {}

const LOADING_ROWS = [0, 1, 2, 3, 4, 5] as const;

/**
 * Exibe resultados FTS5 quando há busca textual ou o capítulo completo com barra `De–Até`, `Projetar` e `+ Roteiro`.
 *
 * @param _props - Propriedades do painel de leitura.
 * @returns Elemento JSX do painel de leitura.
 */
export function BibleStudioReadingPane(_props?: BibleStudioReadingPaneProps) {
  const { controller: ctrl, liveVerseNumber } = useBibleStudioContext();
  const lookup = ctrl.currentLookup;
  const hasKeywordSearch = ctrl.hasKeywordSearch;
  const isLoadingChapter = ctrl.isLoadingChapter;
  const selectedRange = ctrl.range.selectedRange;

  const chapterKey = lookup ? `${lookup.version}:${lookup.book}:${lookup.chapter}` : '';
  const scrollContainerRef = useScrollToSelectedVerse(selectedRange?.start ?? null, chapterKey);
  if (hasKeywordSearch) {
    return (
      <BibleStudioKeywordResults
        results={ctrl.suggestedVerses}
        isLoading={ctrl.isLoadingSuggest}
        onSelectResult={ctrl.handleSelectKeywordResult}
        onAddReferenceToLiturgy={ctrl.handleAddReferenceToLiturgy}
        onClearSearch={ctrl.clearSearch}
      />
    );
  }

  return (
    <Surface tone="canvas" overflow="hidden" className="flex h-full min-h-0 min-w-0 flex-col">
      <BibleStudioChapterToolbar
        lookup={lookup}
        activeBook={ctrl.activeBook}
        selectedRange={selectedRange}
        targetReferenceLabel={ctrl.targetReferenceLabel}
        feedbackMessage={ctrl.feedbackMessage}
        onStepChapter={ctrl.handleStepChapter}
        onSetRange={ctrl.range.setRange}
        onClearRange={ctrl.range.clearRange}
        onProjectSelection={ctrl.handleProjectSelection}
        onAddSelectionToLiturgy={ctrl.handleAddSelectionToLiturgy}
      />

      <div ref={scrollContainerRef} className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-2.5 py-3">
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
          lookup.verses.map((verseItem, index) => {
            const isLive = liveVerseNumber === verseItem.verse;
            const isInRange = Boolean(
              selectedRange && verseItem.verse >= selectedRange.start && verseItem.verse <= selectedRange.end,
            );
            const secondaryVerse = lookup.secondaryVerses?.[index];
            const cardVariant = isLive ? 'positive' : isInRange ? 'active' : 'ghost';
            const verseRef = `${lookup.book} ${lookup.chapter}:${verseItem.verse}`;
            return (
              <Card
                key={verseItem.id}
                variant={cardVariant}
                padding="sm"
                gap="sm"
                data-verse-number={verseItem.verse}
                className="group flex items-start"
              >
                <Button
                  variant="unstyled"
                  size="fill"
                  onClick={event => ctrl.handleClickVerse(verseItem.verse, event.shiftKey)}
                  onDoubleClick={() => ctrl.handleProjectVerse(index)}
                  className="min-w-0 flex-1"
                >
                  <span className="flex min-w-0 items-start gap-3 text-left">
                    <span className="w-6 shrink-0 pt-0.5 font-mono text-xs tabular-nums text-subtle-foreground">
                      {String(verseItem.verse).padStart(2, '0')}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <span className="text-sm leading-relaxed text-foreground">{verseItem.text}</span>
                      {secondaryVerse && (
                        <Surface border="top" padding="t-sm">
                          <span className="text-sm leading-relaxed text-warning-soft">
                            [{lookup.dualVersion}] {secondaryVerse.text}
                          </span>
                        </Surface>
                      )}
                    </span>
                  </span>
                </Button>
                <div className="flex shrink-0 items-center gap-1 pt-0.5">
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    reveal="hover"
                    aria-label={`Adicionar ${verseRef} ao roteiro`}
                    title={`Adicionar ${verseRef} ao roteiro`}
                    onClick={() => ctrl.handleAddReferenceToLiturgy(verseRef)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </Surface>
  );
}
