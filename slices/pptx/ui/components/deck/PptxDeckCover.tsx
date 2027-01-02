/**
 * @module slices/pptx/ui/components/deck/PptxDeckCover
 * @description Miniatura e overlay de progresso (`rendering` vs `queued`) para o card de apresentação PPTX/PDF.
 */

import { useSignal } from '@preact/signals-react';
import { Loader2, Presentation } from '@ui/components/ui/icons';
import { Surface } from '@ui/components/ui/surface';
import type { PptxPresentation } from '../../../contracts/pptx-contracts';
import type { PptxDeckRenderState, PptxSlideProgress } from '../../types/pptx-files-types';

/** Propriedades da miniatura com suporte a estado esmaecido durante re-renderização. */
interface PptxDeckCoverProps {
  deck: PptxPresentation;
  renderState: PptxDeckRenderState;
  slideProgress?: PptxSlideProgress;
}

function DeckCoverOverlay({
  renderState,
  slideProgress,
}: {
  renderState: PptxDeckRenderState;
  slideProgress?: PptxSlideProgress;
}) {
  if (renderState === 'idle') return null;

  const slideLabel =
    renderState === 'rendering' && slideProgress && slideProgress.total > 0
      ? `${Math.min(slideProgress.current, slideProgress.total)}/${slideProgress.total}`
      : null;

  return (
    <Surface
      tone="scrim-soft"
      data-testid={renderState === 'rendering' ? 'pptx-deck-rendering-badge' : 'pptx-deck-queued-badge'}
      className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
    >
      <Surface tone="glass-card" radius="md" padding="xs" gap="xs" textSize="2xs" className="flex items-center">
        {renderState === 'rendering' ? (
          <>
            <Loader2 className="h-3 w-3 shrink-0 animate-spin text-foreground" aria-hidden="true" />
            {slideLabel && (
              <span className="font-medium leading-none tabular-nums text-foreground-strong">{slideLabel}</span>
            )}
          </>
        ) : (
          <span className="font-medium leading-none text-muted-foreground">Na fila</span>
        )}
      </Surface>
    </Surface>
  );
}

/**
 * Renderiza a capa do primeiro slide preservando a imagem esmaecida enquanto o deck está na fila ou renderizando.
 */
export function PptxDeckCover({ deck, renderState, slideProgress }: PptxDeckCoverProps) {
  const isLoaded = useSignal(false);
  const hasError = useSignal(false);
  const coverUrl = deck.slides[0]?.imageUrl;
  const isDimmed = renderState !== 'idle';

  return (
    <>
      {coverUrl && !hasError.value ? (
        <img
          src={coverUrl}
          alt={deck.title}
          draggable={false}
          loading="lazy"
          decoding="async"
          data-loaded={isLoaded.value ? 'true' : 'false'}
          onLoad={() => {
            isLoaded.value = true;
          }}
          onError={() => {
            hasError.value = true;
          }}
          className={`h-full w-full object-cover opacity-0 transition-opacity duration-150 ${isDimmed ? 'data-[loaded=true]:opacity-45' : 'data-[loaded=true]:opacity-100'}`}
        />
      ) : (
        <Presentation className={`h-5 w-5 text-muted-foreground ${isDimmed ? 'opacity-45' : ''}`} />
      )}
      <DeckCoverOverlay renderState={renderState} slideProgress={slideProgress} />
    </>
  );
}
