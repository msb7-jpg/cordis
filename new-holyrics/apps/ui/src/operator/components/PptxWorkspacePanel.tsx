/**
 * @module ui/operator/components/PptxWorkspacePanel
 * @description Grade interativa de slides PPTX no Workspace central do operador.
 */

import { ChevronLeft, ChevronRight, Presentation } from 'lucide-react';
import type { ActionCommand, SlideItem } from '@lumen/core';
import { SlidePreviewCard } from '@slices/navigation/ui/components/SlidePreviewCard';
import { buildPptxPresentCommand, type WorkspaceItem } from '../hooks/operator-projection-helpers';

interface PptxWorkspacePanelProps {
  slides: SlideItem[];
  deckTitle: string;
  pptxItem: Extract<WorkspaceItem, { type: 'PPTX' }> | null;
  liveSlideIndex: number;
  isLive: boolean;
  workspaceFocusedIndex: number;
  setWorkspaceFocusedIndex: (updater: number | ((prev: number) => number)) => void;
  dispatch: (cmd: ActionCommand) => void;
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
}: PptxWorkspacePanelProps) {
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
