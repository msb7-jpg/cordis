/**
 * @module slices/bible/ui/components/BibleVerseGrid
 * @description Grid de versículos bíblicos de uma passagem selecionada com suporte a Tela Dividida (Dual Version).
 */

import { BookOpen, Columns2, Plus } from 'lucide-react';
import { Button } from '@ui/components/ui/button';
import { Card } from '@ui/components/ui/card';
import { LiveIndicator } from '@ui/components/ui/live-indicator';
import { Surface } from '@ui/components/ui/surface';
import type { BibleLookupResponse } from '../../contracts/bible-contracts';

/**
 * Propriedades do grid de versículos bíblicos.
 */
interface BibleVerseGridProps {
  activeBible: BibleLookupResponse;
  activeSlideIndex?: number;
  isLiveOnScreen?: boolean;
  focusedIndex?: number;
  dualVersion?: string | null;
  onChangeDualVersion?: (dualVersion: string | null) => void;
  onSelectVerse?: (index: number) => void;
  onProjectVerse?: (index: number) => void;
  onAddToLiturgy?: () => void;
}

/**
 * Grid de versículos de uma leitura bíblica no painel central do operador.
 */
export function BibleVerseGrid({
  activeBible,
  activeSlideIndex,
  isLiveOnScreen,
  focusedIndex,
  dualVersion,
  onChangeDualVersion,
  onSelectVerse,
  onProjectVerse,
  onAddToLiturgy,
}: BibleVerseGridProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="mb-1.5 flex items-center justify-between gap-2 text-xs font-semibold">
        <span className="flex items-center gap-2 truncate uppercase text-foreground">
          <BookOpen className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
          <span className="truncate">
            {activeBible.reference} ({activeBible.version}
            {activeBible.dualVersion ? ` + ${activeBible.dualVersion}` : ''})
          </span>
        </span>

        <div className="flex items-center gap-2 shrink-0">
          {onAddToLiturgy && (
            <Button
              size="sm"
              variant="secondary"
              onClick={onAddToLiturgy}
              title="Adicionar passagem ao Roteiro de Culto"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Roteiro</span>
            </Button>
          )}
          {onChangeDualVersion && (
            <Button
              size="sm"
              variant={dualVersion ? 'subtle' : 'secondary'}
              onClick={() => onChangeDualVersion(dualVersion ? null : 'NVI')}
              title="Exibir duas traduções bíblicas lado a lado no telão"
            >
              <Columns2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{dualVersion ? `2ª Versão: ${dualVersion}` : 'Comparar Versão'}</span>
            </Button>
          )}
          <span className="font-mono text-caption tabular-nums text-subtle-foreground">
            {activeBible.verses.length} {activeBible.verses.length === 1 ? 'versículo' : 'versículos'}
          </span>
        </div>
      </div>

      {activeBible.verses.map((verseItem, index) => {
        const isCurrentLive = Boolean(isLiveOnScreen && activeSlideIndex === index);
        const isFocused = !isCurrentLive && focusedIndex === index;
        const secondaryVerse = activeBible.secondaryVerses?.[index];

        return (
          <Card
            key={verseItem.id}
            variant={isCurrentLive ? 'positive' : isFocused ? 'active' : 'default'}
            padding="md"
            interactive
            onClick={() => onSelectVerse?.(index)}
            onDoubleClick={() => onProjectVerse?.(index)}
            className="group relative flex"
          >
            {isCurrentLive && <LiveIndicator variant="icon" className="absolute top-3 right-3" />}

            <span
              className={
                isCurrentLive
                  ? 'mr-3.5 pt-0.5 font-mono text-xs font-medium tabular-nums text-foreground-secondary'
                  : 'mr-3.5 pt-0.5 font-mono text-xs tabular-nums text-subtle-foreground'
              }
            >
              {String(verseItem.verse).padStart(2, '0')}
            </span>

            <div className="flex flex-1 min-w-0 flex-col gap-1.5 pr-7">
              <p className="font-sans text-sm leading-relaxed text-foreground">{verseItem.text}</p>

              {secondaryVerse && (
                <Surface border="top" padding="t-sm">
                  <p className="font-sans text-sm leading-relaxed text-warning-soft">
                    <span className="mr-1.5 font-mono text-2xs font-bold text-warning-foreground">
                      [{activeBible.dualVersion}]
                    </span>
                    {secondaryVerse.text}
                  </p>
                </Surface>
              )}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
