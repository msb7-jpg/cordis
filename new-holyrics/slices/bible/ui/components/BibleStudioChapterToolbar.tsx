/**
 * @module slices/bible/ui/components/BibleStudioChapterToolbar
 * @description Barra de capítulo, seletor de intervalo `De–Até`, `Projetar` e `+ Roteiro` do `BibleStudioModal`.
 */

import { ChevronLeft, ChevronRight, Play, Plus } from 'lucide-react';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Label } from '@ui/components/ui/label';
import { Select } from '@ui/components/ui/select';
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
        size="xs"
        aria-label="Versículo inicial"
        value={String(selectedRange?.start ?? 1)}
        onChange={event => {
          const startVal = Number.parseInt(event.target.value, 10);
          onSetRange(startVal, Math.max(startVal, selectedRange?.end ?? startVal), total);
        }}
        className="w-16"
      >
        {verseNumbers.map(num => (
          <option key={num} value={String(num)}>
            v. {num}
          </option>
        ))}
      </Select>
      <Label size="caption" tone="muted">
        até
      </Label>
      <Select
        size="xs"
        aria-label="Versículo final"
        value={String(selectedRange?.end ?? total)}
        onChange={event => {
          const endVal = Number.parseInt(event.target.value, 10);
          onSetRange(Math.min(selectedRange?.start ?? 1, endVal), endVal, total);
        }}
        className="w-16"
      >
        {verseNumbers.map(num => (
          <option key={num} value={String(num)}>
            v. {num}
          </option>
        ))}
      </Select>
      {selectedRange && (
        <Button size="xs" variant="ghost" onClick={onClearRange}>
          Limpar
        </Button>
      )}
    </div>
  );
}

/**
 * Renderiza navegação de capítulo, controles `De–Até` e ações `Projetar` / `+ Roteiro`.
 */
export function BibleStudioChapterToolbar(props: BibleStudioChapterToolbarProps) {
  const { lookup, activeBook, selectedRange, feedbackMessage } = props;
  const verseNumbers = lookup ? lookup.verses.map(item => item.verse) : [];
  const canPrev = Boolean(activeBook && lookup && lookup.chapter > 1);
  const canNext = Boolean(activeBook && lookup && lookup.chapter < activeBook.chaptersCount);
  const projectLabel =
    selectedRange && selectedRange.start < selectedRange.end
      ? `Projetar ${selectedRange.start}–${selectedRange.end}`
      : 'Projetar';
  const versionLabel = lookup ? `${lookup.version}${lookup.dualVersion ? ` + ${lookup.dualVersion}` : ''}` : '';

  return (
    <Surface tone="base-subtle" border="bottom" padding="bar-sm" gap="sm" className="flex shrink-0 flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <Button
            size="icon-xs"
            variant="secondary"
            disabled={!canPrev}
            aria-label="Capítulo anterior"
            onClick={() => props.onStepChapter(-1)}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          <span className="truncate text-sm font-semibold text-foreground">
            {lookup ? `${lookup.book} ${lookup.chapter}` : 'Bíblia'}
          </span>
          {lookup && (
            <Badge variant="secondary" size="xs">
              {versionLabel}
            </Badge>
          )}
          <Button
            size="icon-xs"
            variant="secondary"
            disabled={!canNext}
            aria-label="Próximo capítulo"
            onClick={() => props.onStepChapter(1)}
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
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="default" disabled={!lookup} onClick={props.onProjectSelection}>
          <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>{projectLabel}</span>
        </Button>
        <Button size="sm" variant="accent-subtle" disabled={!lookup} onClick={props.onAddSelectionToLiturgy}>
          <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Roteiro · {props.targetReferenceLabel}</span>
        </Button>
        {feedbackMessage && (
          <Badge variant="positive" size="xs">
            {feedbackMessage}
          </Badge>
        )}
      </div>
    </Surface>
  );
}
