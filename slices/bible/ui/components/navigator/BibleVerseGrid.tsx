/**
 * @module slices/bible/ui/components/BibleVerseGrid
 * @description Grid enxuto de versículos de uma leitura do Roteiro com suporte a intervalo X–Y e Tela Dividida (Dual Version).
 */

import { FrozenIndicatorIcon } from '@slices/navigation/ui/components/live-strip/FrozenIndicatorIcon';
import { useFrozenSnapshot } from '@slices/navigation/ui/store/frozen-snapshot-store';
import { Card } from '@ui/components/ui/card';
import { SlidingHighlight, SlidingHighlightScope } from '@ui/components/ui/motion/SlidingHighlight';
import { Surface } from '@ui/components/ui/surface';
import type { BibleLookupResponse, BibleVerse } from '../../../contracts/bible-contracts';
import { useBibleVersionsQuery } from '../../queries/bible-queries';
import { useScrollToSelectedVerse } from '../../hooks/useScrollToSelectedVerse';
import { useVerseRangeSelection } from '../../hooks/useVerseRangeSelection';
import {
  formatVerseSelectionReference,
  resolveBibleDragReference,
  writeBibleDragData,
} from '../../utils/verse-range-helpers';
import { BibleVerseGridHeader } from './BibleVerseGridHeader';

interface BibleVerseGridProps {
  activeBible: BibleLookupResponse;
  activeSlideIndex?: number;
  isLiveOnScreen?: boolean;
  focusedIndex?: number;
  dualVersion?: string | null;
  onChangeDualVersion?: (dualVersion: string | null) => void;
  onSelectVerse?: (index: number) => void;
  onProjectVerse?: (index: number) => void;
  onAddToLiturgy?: (reference: string, version: string, dualVersion?: string) => void;
  onOpenBibleStudio?: () => void;
}

function BibleVerseRowCard({
  verseItem,
  secondaryVerse,
  dualVersion,
  variant,
  isLive,
  isDimmed,
  isFrozen,
  onClick,
  onDoubleClick,
  onDragStart,
}: {
  verseItem: BibleVerse;
  secondaryVerse?: BibleVerse;
  dualVersion?: string;
  variant: 'positive' | 'selected' | 'active' | 'muted' | 'ghost' | 'default';
  isLive: boolean;
  isDimmed: boolean;
  isFrozen: boolean;
  onClick: (isShiftKey: boolean) => void;
  onDoubleClick: () => void;
  onDragStart: (event: React.DragEvent<HTMLDivElement>) => void;
}) {
  const textToneClass = isLive
    ? 'text-foreground-strong'
    : isDimmed
      ? 'text-foreground-soft/75 transition-colors group-hover:text-foreground'
      : 'text-foreground';

  return (
    <Card
      variant={variant}
      padding="md"
      gap="sm"
      interactive
      draggable
      data-verse-number={verseItem.verse}
      onDragStart={onDragStart}
      onClick={event => onClick(event.shiftKey)}
      onDoubleClick={onDoubleClick}
      className="group relative flex items-start"
    >
      <SlidingHighlight active={isLive} tone="positive" radius="xl" />
      <span className="relative z-10 flex min-w-0 flex-1 items-start gap-3 text-left">
        <span className="w-6 shrink-0 pt-0.5 font-mono text-xs tabular-nums text-subtle-foreground">
          {String(verseItem.verse).padStart(2, '0')}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className={`font-sans text-sm leading-7 ${textToneClass}`}>{verseItem.text}</span>
          {secondaryVerse && (
            <Surface border="top" padding="t-sm">
              <span className="font-sans text-sm leading-relaxed text-warning-soft">
                [{dualVersion}] {secondaryVerse.text}
              </span>
            </Surface>
          )}
        </span>
        {isFrozen && <FrozenIndicatorIcon className="mt-1" />}
      </span>
    </Card>
  );
}

function resolveVerseRowVariant(isCurrentLive: boolean, isInRange: boolean, isFocused: boolean): 'ghost' | 'muted' {
  if (isCurrentLive) return 'ghost';
  return isInRange || isFocused ? 'muted' : 'ghost';
}

function isFrozenBibleChapter(frozenSnapshot: ReturnType<typeof useFrozenSnapshot>, reference: string): boolean {
  if (frozenSnapshot?.mode !== 'BIBLE') return false;
  return (
    frozenSnapshot.title === reference ||
    frozenSnapshot.reference === reference ||
    frozenSnapshot.reference.startsWith(`${reference} `)
  );
}

function resolveVerseGridMeta(
  activeBible: BibleVerseGridProps['activeBible'],
  dualVersion: BibleVerseGridProps['dualVersion'],
  selectedRange: ReturnType<typeof useVerseRangeSelection>['selectedRange'],
) {
  const secondaryByVerse = new Map((activeBible.secondaryVerses ?? []).map(secondary => [secondary.verse, secondary]));
  const maxVerse = activeBible.verses[activeBible.verses.length - 1]?.verse ?? activeBible.verses.length;
  const targetRef = selectedRange
    ? formatVerseSelectionReference(activeBible.book, activeBible.chapter, selectedRange, maxVerse)
    : activeBible.reference;
  const effectiveDualVersion = (dualVersion !== undefined ? dualVersion : activeBible.dualVersion) || undefined;
  const versionBadge =
    activeBible.dualVersion && secondaryByVerse.size > 0
      ? `${activeBible.version} + ${activeBible.dualVersion}`
      : activeBible.version;
  return { secondaryByVerse, maxVerse, targetRef, effectiveDualVersion, versionBadge };
}

/**
 * Exibe a passagem bíblica ativa no Workspace com destaque ao vivo, seleção de sub-intervalo `X–Y` e atalho para o `BibleStudioModal`.
 */
export function BibleVerseGrid(props: BibleVerseGridProps) {
  const { activeBible, activeSlideIndex, isLiveOnScreen, focusedIndex, dualVersion, onAddToLiturgy } = props;
  const resetKey = `${activeBible.version}:${activeBible.book}:${activeBible.chapter}`;
  const range = useVerseRangeSelection(resetKey);
  const liveVerseNumber =
    isLiveOnScreen && activeSlideIndex !== undefined ? (activeBible.verses[activeSlideIndex]?.verse ?? null) : null;
  const scrollContainerRef = useScrollToSelectedVerse(liveVerseNumber, resetKey);
  const versionsQuery = useBibleVersionsQuery();
  const frozenSnapshot = useFrozenSnapshot();
  const isChapterFrozen = isFrozenBibleChapter(frozenSnapshot, activeBible.reference);
  const nextDualVersion = (versionsQuery.data ?? []).find(ver => ver.id !== activeBible.version)?.id ?? null;
  const { secondaryByVerse, maxVerse, targetRef, effectiveDualVersion, versionBadge } = resolveVerseGridMeta(
    activeBible,
    dualVersion,
    range.selectedRange,
  );

  return (
    <div ref={scrollContainerRef} className="flex flex-col gap-1">
      <BibleVerseGridHeader
        reference={activeBible.reference}
        versionBadge={versionBadge}
        targetRef={targetRef}
        hasSelectedRange={Boolean(range.selectedRange)}
        version={activeBible.version}
        dualVersion={dualVersion}
        nextDualVersion={nextDualVersion}
        isDualButtonDisabled={!dualVersion && nextDualVersion === null}
        onAddToLiturgy={onAddToLiturgy}
        onChangeDualVersion={props.onChangeDualVersion}
      />

      <SlidingHighlightScope scopeId="bible-verse-grid">
        {activeBible.verses.map((verseItem, index) => {
          const isCurrentLive = Boolean(isLiveOnScreen && activeSlideIndex === index);
          const isInRange = range.isVerseInRange(verseItem.verse);
          const variant = resolveVerseRowVariant(isCurrentLive, isInRange, focusedIndex === index);
          return (
            <BibleVerseRowCard
              key={verseItem.id}
              verseItem={verseItem}
              secondaryVerse={secondaryByVerse.get(verseItem.verse)}
              dualVersion={activeBible.dualVersion}
              variant={variant}
              isLive={isCurrentLive}
              isDimmed={Boolean(isLiveOnScreen && !isCurrentLive)}
              isFrozen={isChapterFrozen && frozenSnapshot?.slideIndex === index}
              onClick={shift => {
                props.onSelectVerse?.(index);
                if (shift) range.extendTo(verseItem.verse, maxVerse);
                else range.selectSingle(verseItem.verse);
              }}
              onDoubleClick={() => props.onProjectVerse?.(index)}
              onDragStart={event => {
                const dragRef = resolveBibleDragReference(
                  activeBible.book,
                  activeBible.chapter,
                  verseItem.verse,
                  range.selectedRange,
                  maxVerse,
                );
                writeBibleDragData(event.dataTransfer, {
                  reference: dragRef,
                  version: activeBible.version,
                  dualVersion: effectiveDualVersion,
                });
              }}
            />
          );
        })}
      </SlidingHighlightScope>
    </div>
  );
}
