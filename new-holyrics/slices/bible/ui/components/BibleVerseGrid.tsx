/**
 * @module slices/bible/ui/components/BibleVerseGrid
 * @description Grid de versículos bíblicos de uma passagem selecionada com suporte a Tela Dividida (Dual Version).
 */

import { BookOpen, Columns2 } from 'lucide-react';
import { Button } from '@ui/components/ui/button';
import { LiveIndicator } from '@ui/components/ui/live-indicator';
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
}

function getVerseStyles(isCurrentLive: boolean, isFocused: boolean) {
  if (isCurrentLive) {
    return {
      container: 'bg-zinc-900 border border-zinc-300 ring-1 ring-zinc-200',
      number: 'text-zinc-200 font-medium',
      text: 'text-zinc-50 font-medium',
    };
  }
  if (isFocused) {
    return {
      container: 'bg-zinc-900/90 border border-zinc-700',
      number: 'text-zinc-300',
      text: 'text-zinc-100',
    };
  }
  return {
    container: 'bg-zinc-900/40 hover:bg-zinc-900/80 border border-zinc-800/60 hover:border-zinc-700',
    number: 'text-zinc-500 group-hover:text-zinc-400',
    text: 'text-zinc-300 group-hover:text-zinc-100',
  };
}

/**
 * Grid de versículos de uma leitura bíblica no painel central do operador.
 *
 * @param props - Propriedades do grid contendo a leitura ativa, estado de foco/projeção e callbacks.
 * @returns Elemento JSX com os versículos listados.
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
}: BibleVerseGridProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
        <span className="uppercase truncate flex items-center gap-2 text-zinc-100">
          <BookOpen className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
          <span>
            {activeBible.reference} ({activeBible.version}
            {activeBible.dualVersion ? ` + ${activeBible.dualVersion}` : ''})
          </span>
        </span>

        <div className="flex items-center gap-2">
          {onChangeDualVersion && (
            <Button
              size="sm"
              variant={dualVersion ? 'activeInfo' : 'secondary'}
              onClick={() => onChangeDualVersion(dualVersion ? null : 'NVI')}
              title="Exibir duas traduções bíblicas lado a lado no telão"
            >
              <Columns2 className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
              <span>{dualVersion ? `2ª Versão: ${dualVersion}` : 'Comparar Versão'}</span>
            </Button>
          )}
          <span className="text-[11px] text-zinc-500 tabular-nums font-mono">
            {activeBible.verses.length} {activeBible.verses.length === 1 ? 'versículo' : 'versículos'}
          </span>
        </div>
      </div>

      {activeBible.verses.map((verseItem, index) => {
        const isCurrentLive = Boolean(isLiveOnScreen && activeSlideIndex === index);
        const isFocused = !isCurrentLive && focusedIndex === index;
        const secondaryVerse = activeBible.secondaryVerses?.[index];
        const styles = getVerseStyles(isCurrentLive, isFocused);

        return (
          <div
            key={verseItem.id}
            onClick={() => onSelectVerse?.(index)}
            onDoubleClick={() => onProjectVerse?.(index)}
            className={`group relative flex cursor-pointer rounded-xl p-4 transition select-none ${styles.container}`}
          >
            {isCurrentLive && <LiveIndicator variant="icon" className="absolute top-3 right-3" />}

            <span className={`mr-3.5 tabular-nums font-mono text-xs pt-0.5 select-none ${styles.number}`}>
              {String(verseItem.verse).padStart(2, '0')}
            </span>

            <div className="flex-1 flex flex-col gap-1.5 pr-7">
              <p className={`font-sans text-[14px] leading-relaxed transition-colors ${styles.text}`}>
                {verseItem.text}
              </p>

              {secondaryVerse && (
                <p className="border-t border-white/5 pt-1.5 font-sans text-sm leading-relaxed text-amber-200/90">
                  <span className="mr-1.5 font-mono text-[10px] font-bold text-amber-400">
                    [{activeBible.dualVersion}]
                  </span>
                  {secondaryVerse.text}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
