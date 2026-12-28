/**
 * @module slices/remote/ui/components/OperatorRemoteBibleTab
 * @description Aba de Bíblia inteligente do console remoto móvel com projeção imediata e controles de versículo.
 */

import { ChevronLeft, ChevronRight } from '@ui/components/ui/icons';
import type { ActionCommand, ScreenState } from '@cordis/core';
import type { BibleLookupResponse } from '@slices/bible/contracts/bible-contracts';
import { BibleSearchExplorer } from '@slices/bible/ui/components/BibleSearchExplorer';
import { FrozenIndicatorIcon } from '@slices/navigation/ui/components/FrozenIndicatorIcon';
import { useFrozenSnapshot } from '@slices/navigation/ui/store/frozen-snapshot-store';
import { Button } from '@ui/components/ui/button';
import { Surface } from '@ui/components/ui/surface';

/**
 * Propriedades da aba bíblica do controle remoto móvel.
 */
interface OperatorRemoteBibleTabProps {
  state?: ScreenState;
  feedback: string | null;
  dispatch: (command: ActionCommand) => void;
  onSetFeedback: (message: string) => void;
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
 * Renderiza o explorador bíblico móvel com faixa "No ar" e navegação rápida Anterior/Próximo.
 */
export function OperatorRemoteBibleTab({
  state,
  feedback,
  dispatch,
  onSetFeedback,
  onAddBibleItem,
}: OperatorRemoteBibleTabProps) {
  const frozenSnapshot = useFrozenSnapshot();
  const isBibleFrozen = frozenSnapshot?.mode === 'BIBLE';

  return (
    <div className="flex flex-col gap-3">
      {state?.mode === 'BIBLE' && (
        <Surface
          tone="base"
          border="all"
          radius="lg"
          padding="sm"
          gap="sm"
          className="flex items-center justify-between"
        >
          <div className="flex min-w-0 flex-col">
            <span className="flex items-center gap-1.5 truncate text-xs font-semibold text-live-foreground">
              <span className="truncate">{state.foreground.reference || state.foreground.title}</span>
              {isBibleFrozen && <FrozenIndicatorIcon className="h-3 w-3" />}
            </span>
            <span className="truncate text-2xs text-muted-foreground">No ar — toque para trocar versículo</span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              size="icon-lg"
              variant="secondary"
              aria-label="Versículo anterior"
              onClick={() => dispatch({ type: 'NAV_PREV' })}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              size="icon-lg"
              variant="secondary"
              aria-label="Próximo versículo"
              onClick={() => dispatch({ type: 'NAV_NEXT' })}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </Surface>
      )}
      <BibleSearchExplorer
        layout="mobile"
        liveReference={state?.mode === 'BIBLE' ? state.foreground.reference : null}
        onProjectLookup={(lookup, verseIndex) => {
          projectBibleLookup(lookup, verseIndex, dispatch);
          onSetFeedback(`Projetado: ${lookup.reference}`);
        }}
        onAddVerseToLiturgy={(reference, version) => {
          onAddBibleItem(reference, version);
          onSetFeedback(`Adicionado ao roteiro: ${reference}`);
        }}
      />
      {feedback && <span className="text-xs text-live-foreground">{feedback}</span>}
    </div>
  );
}
