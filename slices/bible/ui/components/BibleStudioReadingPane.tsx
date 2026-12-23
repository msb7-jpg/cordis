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
import type { BibleBookSummary, BibleLookupResponse, BibleSearchResult } from '../../contracts/bible-contracts';
import { useScrollToSelectedVerse } from '../hooks/useScrollToSelectedVerse';
import type { VerseRangeBounds } from '../hooks/verse-range-helpers';
import { BibleStudioChapterToolbar } from './BibleStudioChapterToolbar';
import { BibleStudioKeywordResults } from './BibleStudioKeywordResults';

/**
 * Propriedades do painel esquerdo de leitura e resultados do `BibleStudioModal`.
 */
interface BibleStudioReadingPaneProps {
  lookup: BibleLookupResponse | null;
  activeBook: BibleBookSummary | null;
  hasKeywordSearch: boolean;
  keywordResults: BibleSearchResult[];
  isLoadingChapter: boolean;
  isLoadingSuggest: boolean;
  selectedRange: VerseRangeBounds | null;
  targetReferenceLabel: string;
  liveVerseNumber: number | null;
  feedbackMessage: string | null;
  onStepChapter: (delta: -1 | 1) => void;
  onClickVerse: (verseNumber: number, isShiftKey: boolean) => void;
  onProjectVerse: (verseIndex: number) => void;
  onProjectSelection: () => void;
  onSetRange: (start: number, end: number, maxVerse: number) => void;
  onClearRange: () => void;
  onAddSelectionToLiturgy: () => void;
  onAddReferenceToLiturgy: (reference: string) => void;
  onSelectKeywordResult: (result: BibleSearchResult, projectImmediately: boolean) => void;
  onClearSearch: () => void;
}

const LOADING_ROWS = [0, 1, 2, 3, 4, 5] as const;

/**
 * Exibe resultados FTS5 quando há busca textual ou o capítulo completo com barra `De–Até`, `Projetar` e `+ Roteiro`.
 */
export function BibleStudioReadingPane(props: BibleStudioReadingPaneProps) {
  const { lookup, hasKeywordSearch, isLoadingChapter, selectedRange, liveVerseNumber } = props;
  const chapterKey = lookup ? `${lookup.version}:${lookup.book}:${lookup.chapter}` : '';
  const scrollContainerRef = useScrollToSelectedVerse(selectedRange?.start ?? null, chapterKey);
  if (hasKeywordSearch) {
    return (
      <BibleStudioKeywordResults
        results={props.keywordResults}
        isLoading={props.isLoadingSuggest}
        onSelectResult={props.onSelectKeywordResult}
        onAddReferenceToLiturgy={props.onAddReferenceToLiturgy}
        onClearSearch={props.onClearSearch}
      />
    );
  }

  return (
    <Surface tone="canvas" overflow="hidden" className="flex h-full min-h-0 min-w-0 flex-col">
      <BibleStudioChapterToolbar
        lookup={lookup}
        activeBook={props.activeBook}
        selectedRange={selectedRange}
        targetReferenceLabel={props.targetReferenceLabel}
        feedbackMessage={props.feedbackMessage}
        onStepChapter={props.onStepChapter}
        onSetRange={props.onSetRange}
        onClearRange={props.onClearRange}
        onProjectSelection={props.onProjectSelection}
        onAddSelectionToLiturgy={props.onAddSelectionToLiturgy}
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
                  onClick={event => props.onClickVerse(verseItem.verse, event.shiftKey)}
                  onDoubleClick={() => props.onProjectVerse(index)}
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
                    onClick={() => props.onAddReferenceToLiturgy(verseRef)}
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
