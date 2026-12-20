/**
 * @module ui/operator/components/PptxWorkspacePanel
 * @description Grade interativa de slides PPTX no Workspace central do operador com suporte a aviso de fallback e re-renderização.
 */

import { useSignal } from '@preact/signals-react';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ChevronLeft, ChevronRight, Presentation, RefreshCw } from 'lucide-react';
import type { ActionCommand, SlideItem } from '@lumen/core';
import type { PptxPresentation } from '@slices/pptx/contracts/pptx-contracts';
import { pptxService } from '@slices/pptx/ui/services/pptx-service';
import { pptxQueryKeys } from '@slices/pptx/ui/queries/pptx-queries';
import { SlidePreviewCard } from '@slices/navigation/ui/components/SlidePreviewCard';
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
    try {
      const updated = await pptxService.rerenderPresentation(pptxItem.deckId);
      await queryClient.invalidateQueries({ queryKey: pptxQueryKeys.all });
      onDeckRerendered?.(updated);
    } finally {
      isRerendering.value = false;
    }
  };

  const isFallbackDeck = pptxItem?.renderEngine === 'text_fallback';

  return (
    <section className="flex h-full flex-col bg-zinc-950 p-4 overflow-y-auto">
      <div className="flex flex-1 flex-col gap-3">
        <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <Presentation className="h-4 w-4 text-zinc-400 shrink-0" strokeWidth={1.75} />
            <div className="min-w-0">
              <h3 className="text-xs font-semibold text-zinc-100 truncate">{deckTitle}</h3>
              <p className="text-[10px] tabular-nums font-mono text-zinc-400">
                Slide {workspaceFocusedIndex + 1} de {slides.length}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handlePrev}
              className="flex items-center gap-1 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-200 transition"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Anterior</span>
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="flex items-center gap-1 rounded-md bg-zinc-100 hover:bg-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-900 transition"
            >
              <span>Próximo</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {isFallbackDeck && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-950/25 px-3 py-2 text-[11px] text-amber-200">
            <div className="flex items-start gap-2 min-w-0">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-400" strokeWidth={1.75} />
              <span className="min-w-0">
                {pptxItem.renderWarning ||
                  'Apresentação em modo texto sem motor de renderização visual. Instale o LibreOffice Impress ou exporte como PDF.'}
              </span>
            </div>
            {pptxItem.deckId && (
              <button
                type="button"
                disabled={isRerendering.value}
                onClick={() => void handleRerender()}
                className="flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-900/40 hover:bg-amber-900/60 px-2.5 py-1 text-[11px] font-medium text-amber-100 shrink-0 transition disabled:opacity-50"
              >
                <RefreshCw className={`h-3 w-3 ${isRerendering.value ? 'animate-spin' : ''}`} />
                <span>Re-renderizar</span>
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 auto-rows-max content-start gap-3">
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
    </section>
  );
}
