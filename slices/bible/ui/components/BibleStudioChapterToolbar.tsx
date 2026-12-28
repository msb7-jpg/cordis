/**
 * @module slices/bible/ui/components/BibleStudioChapterToolbar
 * @description Barra de capítulo, seletor de intervalo `De–Até`, `Projetar` e `+ Roteiro` do `BibleStudioModal`.
 */

import { ChevronLeft, ChevronRight, Plus, Tv } from '@ui/components/ui/icons';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Label } from '@ui/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ui/components/ui/select';
import { Surface } from '@ui/components/ui/surface';
import type { BibleBookSummary, BibleLookupResponse } from '../../contracts/bible-contracts';
import type { VerseRangeBounds } from '../hooks/verse-range-helpers';

interface BibleStudioChapterToolbarProps {
  lookup: BibleLookupResponse | null;
  activeBook: BibleBookSummary | null;
  selectedRange: VerseRangeBounds | null;
  targetReferenceLabel: string;
  feedbackMessage: string | null;
  onStepChapter: (delta: -1 | 1) => void;
  onStepVerse?: (delta: -1 | 1) => void;
  onSetRange: (start: number, end: number, maxVerse: number) => void;
  onClearRange: () => void;
  onProjectSelection: () => void;
  onAddSelectionToLiturgy: () => void;
}

function VerseRangeSelects({
  verseNumbers,
  selectedRange,
  onSetRange,
  onClearRange,
}: {
  verseNumbers: number[];
  selectedRange: VerseRangeBounds | null;
  onSetRange: (start: number, end: number, maxVerse: number) => void;
  onClearRange: () => void;
}) {
  const total = verseNumbers.length;
  if (total === 0) return null;
  return (
    <div className="flex items-center gap-1.5">
      <Label size="caption" tone="muted">
        De
      </Label>
      <Select
        value={String(selectedRange?.start ?? 1)}
        onValueChange={nextValue => {
          const startVal = Number.parseInt(nextValue, 10);
          onSetRange(startVal, Math.max(startVal, selectedRange?.end ?? startVal), total);
        }}
      >
        <SelectTrigger size="sm" aria-label="Versículo inicial" className="w-18">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {verseNumbers.map(num => (
            <SelectItem key={num} value={String(num)}>
              v. {num}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Label size="caption" tone="muted">
        até
      </Label>
      <Select
        value={String(selectedRange?.end ?? total)}
        onValueChange={nextValue => {
          const endVal = Number.parseInt(nextValue, 10);
          onSetRange(Math.min(selectedRange?.start ?? 1, endVal), endVal, total);
        }}
      >
        <SelectTrigger size="sm" aria-label="Versículo final" className="w-18">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {verseNumbers.map(num => (
            <SelectItem key={num} value={String(num)}>
              v. {num}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {selectedRange && (
        <Button size="xs" variant="ghost" onClick={onClearRange}>
          Limpar
        </Button>
      )}
    </div>
  );
}

const VERSE_NAV_LABELS = {
  prevLabel: 'Versículo anterior',
  nextLabel: 'Próximo versículo',
  prevTitle: 'Versículo anterior (←)',
  nextTitle: 'Próximo versículo (→)',
} as const;

const CHAPTER_NAV_LABELS = {
  prevLabel: 'Capítulo anterior',
  nextLabel: 'Próximo capítulo',
  prevTitle: 'Capítulo anterior',
  nextTitle: 'Próximo capítulo',
} as const;

function resolveToolbarNavState(props: BibleStudioChapterToolbarProps) {
  const { lookup, activeBook, selectedRange, onStepVerse, onStepChapter } = props;
  const labels = onStepVerse ? VERSE_NAV_LABELS : CHAPTER_NAV_LABELS;
  const stepHandler = onStepVerse ?? onStepChapter;
  const stepBack = () => stepHandler(-1);
  const stepForward = () => stepHandler(1);
  if (!activeBook || !lookup) {
    return { canPrev: false, canNext: false, ...labels, stepBack, stepForward };
  }
  const canPrevChapter = lookup.chapter > 1;
  const canNextChapter = lookup.chapter < activeBook.chaptersCount;
  const currentVerse = selectedRange?.start ?? 1;
  const canPrev = onStepVerse ? currentVerse > 1 || canPrevChapter : canPrevChapter;
  const canNext = onStepVerse ? currentVerse < lookup.verses.length || canNextChapter : canNextChapter;
  return { canPrev, canNext, ...labels, stepBack, stepForward };
}

/**
 * Renderiza navegação de capítulo/versículo, controles `De–Até` e ações `Projetar` / `+ Roteiro`.
 */
export function BibleStudioChapterToolbar(props: BibleStudioChapterToolbarProps) {
  const { lookup, selectedRange, feedbackMessage } = props;
  const verseNumbers = lookup ? lookup.verses.map(item => item.verse) : [];
  const nav = resolveToolbarNavState(props);
  const projectLabel =
    selectedRange && selectedRange.start < selectedRange.end
      ? `Projetar ${selectedRange.start}–${selectedRange.end}`
      : 'Projetar';

  return (
    <Surface tone="transparent" className="shrink-0">
      <div className="flex flex-col gap-2 px-4 pt-3 pb-1.5">
        <div className="flex h-8 flex-wrap items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <Button
              size="icon-sm"
              variant="secondary"
              disabled={!nav.canPrev}
              aria-label={nav.prevLabel}
              title={nav.prevTitle}
              onClick={nav.stepBack}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <span className="truncate text-sm font-semibold text-foreground">
              {lookup ? `${lookup.book} ${lookup.chapter}` : 'Bíblia'}
            </span>
            <Button
              size="icon-sm"
              variant="secondary"
              disabled={!nav.canNext}
              aria-label={nav.nextLabel}
              title={nav.nextTitle}
              onClick={nav.stepForward}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>

          <VerseRangeSelects
            verseNumbers={verseNumbers}
            selectedRange={selectedRange}
            onSetRange={props.onSetRange}
            onClearRange={props.onClearRange}
          />

          <div className="flex shrink-0 items-center gap-2">
            <Button size="sm" variant="default" disabled={!lookup} onClick={props.onProjectSelection}>
              <Tv className="h-3.5 w-3.5" />
              <span>{projectLabel}</span>
            </Button>
            <Button size="sm" variant="secondary" disabled={!lookup} onClick={props.onAddSelectionToLiturgy}>
              <Plus className="h-3.5 w-3.5" />
              <span>Roteiro · {props.targetReferenceLabel}</span>
            </Button>
          </div>
        </div>

        {feedbackMessage && (
          <div className="flex items-center">
            <Badge variant="positive" size="xs">
              {feedbackMessage}
            </Badge>
          </div>
        )}
      </div>
    </Surface>
  );
}
