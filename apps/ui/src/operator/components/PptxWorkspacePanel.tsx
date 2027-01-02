/**
 * @module ui/operator/components/PptxWorkspacePanel
 * @description Grade interativa de slides PPTX no Workspace central do operador com suporte a aviso de fallback e re-renderização.
 */

import { useSignal } from '@preact/signals-react';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Presentation } from '@ui/components/ui/icons';
import type { ActionCommand, SlideItem } from '@cordis/core';
import type { PptxPresentation } from '@slices/pptx/contracts/pptx-contracts';
import { pptxService } from '@slices/pptx/ui/services/pptx-service';
import { pptxQueryKeys } from '@slices/pptx/ui/queries/pptx-queries';
import { SlidePreviewCard } from '@slices/navigation/ui/components/live-strip/SlidePreviewCard';
import { isFrozenPptxDeck, useFrozenSnapshot } from '@slices/navigation/ui/store/frozen-snapshot-store';
import { Button } from '@ui/components/ui/button';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { Surface } from '@ui/components/ui/surface';
import { buildPptxPresentCommand, type WorkspaceItem } from '../utils/operator-projection-helpers';
import { PptxFallbackBanner } from './PptxFallbackBanner';
import { PptxSlideContextMenu } from './PptxSlideContextMenu';

interface SlideMenuState {
  posX: number;
  posY: number;
  slideIndex: number;
  imageUrl?: string;
}

/**
 * Propriedades da grade de slides PPTX/PDF no Workspace central.
 */
interface PptxWorkspacePanelProps {
  slides: SlideItem[];
  deckTitle: string;
  pptxItem: Extract<WorkspaceItem, { type: 'PPTX' }> | null;
  liveSlideIndex: number;
  isLive: boolean;
  workspaceFocusedIndex: number;
  setWorkspaceFocusedIndex: (updater: number | ((prev: number) => number)) => void;
  dispatch: (cmd: ActionCommand) => void;
  onDeckRerendered?: (deck: PptxPresentation) => void;
}

/**
 * Renderiza o cabeçalho de navegação e a grade de cards de slides PPTX no Workspace.
 */
export function PptxWorkspacePanel({
  slides,
  deckTitle,
  pptxItem,
  liveSlideIndex,
  isLive,
  workspaceFocusedIndex,
  setWorkspaceFocusedIndex,
  dispatch,
  onDeckRerendered,
}: PptxWorkspacePanelProps) {
  const queryClient = useQueryClient();
  const isRerendering = useSignal(false);
  const rerenderError = useSignal<string | null>(null);
  const slideMenu = useSignal<SlideMenuState | null>(null);
  const frozenSnapshot = useFrozenSnapshot();
  const isFrozenDeck = Boolean(pptxItem?.deckId && isFrozenPptxDeck(frozenSnapshot, pptxItem.deckId));

  const handlePrev = () => {
    if (isLive) dispatch({ type: 'NAV_PREV' });
    else setWorkspaceFocusedIndex(prev => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    if (isLive) dispatch({ type: 'NAV_NEXT' });
    else setWorkspaceFocusedIndex(prev => Math.min(slides.length - 1, prev + 1));
  };

  const handleProjectSlide = (slideIdx: number) => {
    setWorkspaceFocusedIndex(slideIdx);
    if (isLive) {
      dispatch({ type: 'NAV_GOTO', slideIndex: slideIdx });
      return;
    }
    if (!pptxItem) return;
    const command = buildPptxPresentCommand(pptxItem, slideIdx);
    if (command) dispatch(command);
  };

  const handleRerender = async () => {
    if (!pptxItem?.deckId) return;
    isRerendering.value = true;
    rerenderError.value = null;
    try {
      const updated = await pptxService.rerenderPresentation(pptxItem.deckId);
      await queryClient.invalidateQueries({ queryKey: pptxQueryKeys.all });
      onDeckRerendered?.(updated);
    } catch (error) {
      rerenderError.value =
        error instanceof Error
          ? error.message
          : 'Não foi possível recarregar a apresentação. Verifique se o arquivo ainda está acessível.';
    } finally {
      isRerendering.value = false;
    }
  };

  return (
    <Surface as="section" tone="canvas" overflow="hidden" className="flex h-full min-h-0 flex-col">
      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-1 flex-col gap-3 p-4">
          <Surface border="bottom" padding="b-sm" gap="sm" className="flex items-center justify-between">
            <div className="flex min-w-0 items-center gap-2">
              <Presentation className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
              <div className="min-w-0">
                <h3 className="truncate text-xs font-semibold text-foreground">{deckTitle}</h3>
                <p className="font-mono text-2xs tabular-nums text-muted-foreground">
                  Slide {workspaceFocusedIndex + 1} de {slides.length}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <Button
                variant="secondary"
                size="icon-sm"
                onClick={handlePrev}
                title="Slide anterior"
                aria-label="Slide anterior"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="secondary"
                size="icon-sm"
                onClick={handleNext}
                title="Próximo slide"
                aria-label="Próximo slide"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </Surface>

          {pptxItem && (
            <PptxFallbackBanner
              pptxItem={pptxItem}
              isRerendering={isRerendering.value}
              rerenderError={rerenderError.value}
              onRerender={() => void handleRerender()}
              onDismissError={() => (rerenderError.value = null)}
            />
          )}

          <div className="grid auto-rows-max grid-cols-2 content-start gap-3">
            {slides.map((slide, slideIdx) => {
              const isSlideLive = isLive && liveSlideIndex === slideIdx;
              const isFocused = !isSlideLive && workspaceFocusedIndex === slideIdx;
              return (
                <SlidePreviewCard
                  key={slideIdx}
                  slideNumber={slideIdx + 1}
                  lines={slide.content}
                  imageUrl={slide.imageUrl}
                  isLive={isSlideLive}
                  isFocused={isFocused}
                  isFrozen={isFrozenDeck && frozenSnapshot?.slideIndex === slideIdx}
                  isDimmed={isLive && !isSlideLive && !isFocused}
                  onClick={() => setWorkspaceFocusedIndex(slideIdx)}
                  onDoubleClick={() => handleProjectSlide(slideIdx)}
                  onContextMenu={event => {
                    event.preventDefault();
                    event.stopPropagation();
                    setWorkspaceFocusedIndex(slideIdx);
                    slideMenu.value = {
                      posX: event.clientX,
                      posY: event.clientY,
                      slideIndex: slideIdx,
                      imageUrl: slide.imageUrl,
                    };
                  }}
                />
              );
            })}
          </div>
        </div>
      </ScrollArea>

      {slideMenu.value && (
        <PptxSlideContextMenu
          posX={slideMenu.value.posX}
          posY={slideMenu.value.posY}
          slideIndex={slideMenu.value.slideIndex}
          deckTitle={deckTitle}
          imageUrl={slideMenu.value.imageUrl}
          onProject={() => handleProjectSlide(slideMenu.value?.slideIndex ?? 0)}
          onClose={() => {
            slideMenu.value = null;
          }}
        />
      )}
    </Surface>
  );
}
