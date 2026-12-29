/**
 * @module slices/remote/ui/components/OperatorRemoteBibleTab
 * @description Aba de Bíblia inteligente minimalista e em largura total do console remoto móvel.
 */

import { useSignal } from '@preact/signals-react';
import type { ActionCommand, ScreenState } from '@cordis/core';
import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';
import { BibleSearchExplorer } from '@slices/bible/ui/components/BibleSearchExplorer';
import { FrozenIndicatorIcon } from '@slices/navigation/ui/components/FrozenIndicatorIcon';
import { useFrozenSnapshot } from '@slices/navigation/ui/store/frozen-snapshot-store';
import { LiveIndicator } from '@ui/components/ui/live-indicator';

/**
 * Propriedades da aba bíblica do controle remoto móvel.
 */
interface OperatorRemoteBibleTabProps {
  state?: ScreenState;
  dispatch: (command: ActionCommand) => void;
  onAddBibleItem: (reference: string, version: string) => void;
}

function projectBibleLookup(
  lookup: BibleLookupResponse,
  verseIndex: number,
  dispatch: (command: ActionCommand) => void,
): void {
  const bibleSlides = lookup.verses.map(verseItem => ({
    content: [verseItem.text],
    reference: `${lookup.reference} (v.${verseItem.verse}) [${lookup.version}]`,
  }));
  const targetIndex = Math.max(0, Math.min(verseIndex, bibleSlides.length - 1));
  const targetSlide = bibleSlides[targetIndex];
  if (!targetSlide) return;

  dispatch({
    type: 'PRESENT_ITEM',
    itemId: `bible_${lookup.reference}`,
    mode: 'BIBLE',
    foreground: {
      title: lookup.reference,
      reference: targetSlide.reference,
      content: targetSlide.content,
      slides: bibleSlides,
      slideIndex: targetIndex,
      totalSlides: bibleSlides.length,
    },
  });
}

/**
 * Renderiza o explorador bíblico móvel em largura total com indicador ao vivo minimalista.
 */
export function OperatorRemoteBibleTab({ state, dispatch, onAddBibleItem }: OperatorRemoteBibleTabProps) {
  const liturgyNotice = useSignal<string | null>(null);
  const frozenSnapshot = useFrozenSnapshot();
  const isBibleFrozen = frozenSnapshot?.mode === 'BIBLE';

  const handleAddBibleItem = (reference: string, version: string) => {
    onAddBibleItem(reference, version);
    liturgyNotice.value = `Adicionado ao roteiro: ${reference}`;
    window.setTimeout(() => {
      if (liturgyNotice.value === `Adicionado ao roteiro: ${reference}`) {
        liturgyNotice.value = null;
      }
    }, 2500);
  };

  return (
    <div className="flex flex-col gap-3">
      {state?.mode === 'BIBLE' && (
        <div
          data-testid="remote-bible-live-strip"
          className="flex min-w-0 items-center justify-between gap-2 text-caption text-live-foreground"
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <LiveIndicator variant="dot" />
            <span className="truncate font-mono font-medium">
              {state.foreground.reference || state.foreground.title}
            </span>
            {isBibleFrozen && <FrozenIndicatorIcon className="h-3 w-3 shrink-0" />}
          </span>
        </div>
      )}
      <BibleSearchExplorer
        layout="mobile"
        liveReference={state?.mode === 'BIBLE' ? state.foreground.reference : null}
        onProjectLookup={(lookup, verseIndex) => {
          projectBibleLookup(lookup, verseIndex, dispatch);
        }}
        onAddVerseToLiturgy={handleAddBibleItem}
      />
      {liturgyNotice.value && <span className="text-caption text-muted-foreground">{liturgyNotice.value}</span>}
    </div>
  );
}
