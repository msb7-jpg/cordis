/**
 * @module ui/operator/components/PptxWorkspacePanel
 * @description Grade interativa de slides PPTX no Workspace central do operador com suporte a aviso de fallback e re-renderização.
 */

import { useSignal } from '@preact/signals-react';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ChevronLeft, ChevronRight, Presentation, RefreshCw } from '@ui/components/ui/icons';
import type { ActionCommand, SlideItem } from '@cordis/core';
import type { PptxPresentation } from '@slices/pptx/contracts/pptx-contracts';
import { pptxService } from '@slices/pptx/ui/services/pptx-service';
import { pptxQueryKeys } from '@slices/pptx/ui/queries/pptx-queries';
import { SlidePreviewCard } from '@slices/navigation/ui/components/SlidePreviewCard';
import { Button } from '@ui/components/ui/button';
import { Surface } from '@ui/components/ui/surface';
import { buildPptxPresentCommand, type WorkspaceItem } from '../hooks/operator-projection-helpers';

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
      rerenderError.value = error instanceof Error ? error.message : 'Falha ao re-renderizar a apresentação.';
    } finally {
      isRerendering.value = false;
    }
  };

  const isFallbackDeck = pptxItem?.renderEngine === 'text_fallback';

  return (
    <Surface as="section" tone="canvas" padding="md" overflow="y-auto" className="flex h-full flex-col">
      <div className="flex flex-1 flex-col gap-3">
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
              title={isLive ? 'Slide anterior' : 'Foco anterior'}
              aria-label={isLive ? 'Slide anterior' : 'Foco anterior'}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="secondary"
              size="icon-sm"
              onClick={handleNext}
              title={isLive ? 'Próximo slide' : 'Próximo foco'}
              aria-label={isLive ? 'Próximo slide' : 'Próximo foco'}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </Surface>

        {isFallbackDeck && (
          <Surface
            tone="warning"
            border="warning"
            radius="lg"
            padding="bar-sm"
            gap="sm"
            textSize="caption"
            className="flex items-center justify-between"
          >
            <div className="flex min-w-0 items-start gap-2">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning-foreground" strokeWidth={1.75} />
              <span className="min-w-0">
                {pptxItem.renderWarning ||
                  'Apresentação em modo texto sem motor de renderização visual. Instale o LibreOffice Impress ou exporte como PDF.'}
              </span>
            </div>
            {pptxItem.deckId && (
              <Button
                variant="warning"
                size="sm"
                disabled={isRerendering.value}
                onClick={() => void handleRerender()}
                className="shrink-0"
              >
                <RefreshCw className={isRerendering.value ? 'h-3 w-3 animate-spin' : 'h-3 w-3'} />
                <span>Re-renderizar</span>
              </Button>
            )}
          </Surface>
        )}

        {rerenderError.value && (
          <Surface
            tone="destructive"
            border="destructive"
            radius="lg"
            padding="bar-sm"
            gap="sm"
            textSize="caption"
            className="flex items-center justify-between"
          >
            <span>{rerenderError.value}</span>
            <Button variant="ghost" size="xs" onClick={() => (rerenderError.value = null)}>
              Fechar
            </Button>
          </Surface>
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
                onClick={() => setWorkspaceFocusedIndex(slideIdx)}
                onDoubleClick={() => handleProjectSlide(slideIdx)}
              />
            );
          })}
        </div>
      </div>
    </Surface>
  );
}
