/**
 * @module slices/pptx/ui/components/PptxRenderProgressBar
 * @description Barra compacta de progresso em tempo real para renderização em fila de apresentações PPTX/PDF.
 */

import { useSyncExternalStore } from 'react';
import { Loader2 } from '@ui/components/ui/icons';
import { CollapsibleRegion } from '@ui/components/ui/motion/presence-primitives';
import { Progress } from '@ui/components/ui/progress';
import { Surface } from '@ui/components/ui/surface';
import { pptxRenderProgressStore } from '../../store/pptx-render-progress-store';

/**
 * Exibe progresso ao vivo por apresentação e por slide acima da grade de arquivos PPTX/PDF.
 */
export function PptxRenderProgressBar() {
  const progress = useSyncExternalStore(pptxRenderProgressStore.subscribe, pptxRenderProgressStore.getSnapshot);
  const isActive = progress.status === 'rendering' && progress.totalDecks > 0;
  const deckIndex = Math.min(progress.totalDecks, progress.completedDecks + 1);
  const slideLabel =
    progress.totalSlides > 0
      ? ` · Slide ${Math.min(progress.currentSlide, progress.totalSlides)}/${progress.totalSlides}`
      : '';
  const deckTitle = progress.activeDeckTitle ? ` — ${progress.activeDeckTitle}` : '';
  const slideFraction =
    progress.totalSlides > 0 ? Math.min(progress.currentSlide, progress.totalSlides) / progress.totalSlides : 0;
  const continuousProgress = Math.min(progress.totalDecks, progress.completedDecks + slideFraction);
  const isWaitingFirstSlide = progress.currentSlide === 0;
  const statusText = `Renderizando ${deckIndex} de ${progress.totalDecks}${slideLabel}${deckTitle}`;

  return (
    <CollapsibleRegion isOpen={isActive} className="shrink-0">
      <div className="px-2.5 pt-1.5 pb-0.5">
        <Surface
          tone="base-subtle"
          border="subtle"
          radius="lg"
          padding="x-sm"
          gap="xs"
          data-testid="pptx-render-progress-bar"
          className="flex flex-col"
        >
          <div className="flex min-w-0 items-center gap-1.5 text-2xs text-foreground">
            <Loader2 className="h-3 w-3 shrink-0 animate-spin text-muted-foreground" />
            <span className="min-w-0 truncate tabular-nums">{statusText}</span>
          </div>
          <Progress
            value={continuousProgress}
            max={Math.max(progress.totalDecks, 1)}
            indeterminate={isWaitingFirstSlide}
            ariaLabel="Progresso de renderização das apresentações"
          />
        </Surface>
      </div>
    </CollapsibleRegion>
  );
}
