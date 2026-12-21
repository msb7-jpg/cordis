/**
 * @module slices/bible/ui/components/BibleVerseGrid
 * @description Grid enxuto de versículos de uma leitura do Roteiro com suporte a intervalo X–Y e Tela Dividida (Dual Version).
 */

import { BookOpen, Columns2, Plus } from 'lucide-react';
import { Badge } from '@ui/components/ui/badge';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { LiveIndicator } from '@ui/components/ui/live-indicator';
import { Surface } from '@ui/components/ui/surface';
import type { BibleLookupResponse, BibleVerse } from '../../contracts/bible-contracts';
import { useVerseRangeSelection } from '../hooks/useVerseRangeSelection';
import { formatVerseSelectionReference } from '../hooks/verse-range-helpers';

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
  isCurrentLive,
  verseRef,
  onClick,
  onDoubleClick,
  onAddSingle,
}: {
  verseItem: BibleVerse;
  secondaryVerse?: BibleVerse;
  dualVersion?: string;
  variant: 'positive' | 'selected' | 'active' | 'default';
  isCurrentLive: boolean;
  verseRef: string;
  onClick: (isShiftKey: boolean) => void;
  onDoubleClick: () => void;
  onAddSingle?: () => void;
}) {
  return (
    <Card variant={variant} padding="md" gap="sm" className="group flex items-start">
      <Button
        variant="unstyled"
        size="fill"
        onClick={event => onClick(event.shiftKey)}
        onDoubleClick={onDoubleClick}
        className="min-w-0 flex-1"
      >
        <span className="flex min-w-0 items-start gap-3 text-left">
          <span className="w-6 shrink-0 pt-0.5 font-mono text-xs tabular-nums text-subtle-foreground">
            {String(verseItem.verse).padStart(2, '0')}
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="font-sans text-sm leading-relaxed text-foreground">{verseItem.text}</span>
            {secondaryVerse && (
              <Surface border="top" padding="t-sm">
                <span className="font-sans text-sm leading-relaxed text-warning-soft">
                  [{dualVersion}] {secondaryVerse.text}
                </span>
              </Surface>
            )}
          </span>
        </span>
      </Button>

      <div className="flex shrink-0 items-center gap-1 pt-0.5">
        {isCurrentLive && <LiveIndicator variant="dot" />}
        {onAddSingle && (
          <Button
            variant="ghost"
            size="icon-xs"
            reveal="hover"
            aria-label={`Adicionar ${verseRef} ao roteiro`}
            title={`Adicionar ${verseRef} ao roteiro`}
            onClick={onAddSingle}
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    </Card>
  );
}

/**
 * Exibe a passagem bíblica ativa no Workspace com destaque ao vivo, seleção de sub-intervalo `X–Y` e atalho para o `BibleStudioModal`.
 */
export function BibleVerseGrid(props: BibleVerseGridProps) {
  const { activeBible, activeSlideIndex, isLiveOnScreen, focusedIndex, dualVersion, onAddToLiturgy } = props;
  const range = useVerseRangeSelection();
  const maxVerse = activeBible.verses[activeBible.verses.length - 1]?.verse ?? activeBible.verses.length;
  const targetRef = range.selectedRange
    ? formatVerseSelectionReference(activeBible.book, activeBible.chapter, range.selectedRange, maxVerse)
    : activeBible.reference;
  const versionBadge = `${activeBible.version}${activeBible.dualVersion ? ` + ${activeBible.dualVersion}` : ''}`;

  return (
    <div className="flex flex-col gap-2">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
        <span className="flex min-w-0 items-center gap-2 uppercase text-foreground">
          <BookOpen className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} />
          <span className="truncate">{activeBible.reference}</span>
          <Badge variant="secondary" size="xs">
            {versionBadge}
          </Badge>
        </span>
        <div className="flex shrink-0 items-center gap-1.5">
          {props.onOpenBibleStudio && (
            <Button size="sm" variant="secondary" onClick={props.onOpenBibleStudio} title="Abrir Bíblia Studio (F7)">
              <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Abrir Bíblia (F7)</span>
            </Button>
          )}
          {onAddToLiturgy && (
            <Button
              size="sm"
              variant="accent-subtle"
              onClick={() => onAddToLiturgy(targetRef, activeBible.version, dualVersion || undefined)}
              title={`Adicionar ${targetRef} ao Roteiro de Culto`}
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{range.selectedRange ? `Roteiro · ${targetRef}` : 'Roteiro'}</span>
            </Button>
          )}
          {props.onChangeDualVersion && (
            <Button
              size="sm"
              variant={dualVersion ? 'subtle' : 'secondary'}
              onClick={() => props.onChangeDualVersion?.(dualVersion ? null : 'NVI')}
              title="Exibir duas traduções bíblicas lado a lado no telão"
            >
              <Columns2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{dualVersion ? `2ª: ${dualVersion}` : 'Comparar'}</span>
            </Button>
          )}
        </div>
      </div>

      {activeBible.verses.map((verseItem, index) => {
        const isCurrentLive = Boolean(isLiveOnScreen && activeSlideIndex === index);
        const isInRange = range.isVerseInRange(verseItem.verse);
        const variant = isCurrentLive
          ? 'positive'
          : isInRange
            ? 'selected'
            : focusedIndex === index
              ? 'active'
              : 'default';
        const verseRef = `${activeBible.book} ${activeBible.chapter}:${verseItem.verse}`;
        return (
          <BibleVerseRowCard
            key={verseItem.id}
            verseItem={verseItem}
            secondaryVerse={activeBible.secondaryVerses?.[index]}
            dualVersion={activeBible.dualVersion}
            variant={variant}
            isCurrentLive={isCurrentLive}
            verseRef={verseRef}
            onClick={shift => {
              props.onSelectVerse?.(index);
              if (shift) range.extendTo(verseItem.verse, maxVerse);
              else range.selectSingle(verseItem.verse);
            }}
            onDoubleClick={() => props.onProjectVerse?.(index)}
            onAddSingle={
              onAddToLiturgy ? () => onAddToLiturgy(verseRef, activeBible.version, dualVersion || undefined) : undefined
            }
          />
        );
      })}
    </div>
  );
}
