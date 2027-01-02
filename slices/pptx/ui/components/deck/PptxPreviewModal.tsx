/**
 * @module slices/pptx/ui/components/PptxPreviewModal
 * @description Lightbox 16:9 para pré-visualizar slides de apresentações PPTX/PDF com navegação por setas.
 */

import { useSignal } from '@preact/signals-react';
import { Button } from '@ui/components/ui/button';
import { ChevronLeft, ChevronRight } from '@ui/components/ui/icons';
import { Lightbox } from '@ui/components/ui/lightbox';
import { Surface } from '@ui/components/ui/surface';
import type { PptxPresentation, PptxSlide } from '../../../contracts/pptx-contracts';

/** Propriedades do modal de pré-visualização de slides PPTX/PDF. */
interface PptxPreviewModalProps {
  deck: PptxPresentation | null;
  onClose: () => void;
  onOpenWorkspace: (deck: PptxPresentation) => void;
}

function PptxPreviewActions({
  totalSlides,
  onStep,
  onOpen,
}: {
  totalSlides: number;
  onStep: (delta: -1 | 1) => void;
  onOpen: () => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      {totalSlides > 1 && (
        <>
          <Button variant="secondary" size="icon-sm" aria-label="Slide anterior" onClick={() => onStep(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="secondary" size="icon-sm" aria-label="Próximo slide" onClick={() => onStep(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </>
      )}
      <Button variant="accent" size="sm" onClick={onOpen}>
        Abrir no Workspace
      </Button>
    </div>
  );
}

function PptxSlideContent({ slide, slideNumber }: { slide: PptxSlide | undefined; slideNumber: number }) {
  if (slide?.imageUrl) {
    return <img src={slide.imageUrl} alt={`Slide ${slideNumber}`} className="h-full w-full object-contain" />;
  }
  return (
    <Surface
      tone="elevated"
      padding="lg"
      gap="sm"
      className="flex h-full w-full flex-col items-center justify-center text-center"
    >
      {slide?.title && <p className="max-w-xl text-lg font-semibold text-foreground">{slide.title}</p>}
      {slide?.textLines.map((line, lineIdx) => (
        <p key={`${line}-${lineIdx}`} className="max-w-xl text-base font-medium text-foreground-secondary">
          {line}
        </p>
      ))}
    </Surface>
  );
}

/**
 * Exibe os slides de uma apresentação em lightbox 16:9 com navegação Anterior/Próximo.
 */
export function PptxPreviewModal({ deck, onClose, onOpenWorkspace }: PptxPreviewModalProps) {
  const slideIndex = useSignal(0);
  const totalSlides = deck?.slides.length ?? 0;
  const safeIndex = totalSlides > 0 ? Math.min(slideIndex.value, totalSlides - 1) : 0;

  const handleClose = () => {
    slideIndex.value = 0;
    onClose();
  };

  const stepSlide = (delta: -1 | 1) => {
    if (totalSlides > 0) {
      slideIndex.value = (safeIndex + delta + totalSlides) % totalSlides;
    }
  };

  return (
    <Lightbox
      isOpen={deck !== null}
      onClose={handleClose}
      size="full"
      aspectRatio={16 / 9}
      title={deck ? `${deck.title} • ${safeIndex + 1} / ${totalSlides}` : undefined}
      testId="pptx-preview-modal"
      action={
        deck && (
          <PptxPreviewActions
            totalSlides={totalSlides}
            onStep={stepSlide}
            onOpen={() => {
              onOpenWorkspace(deck);
              handleClose();
            }}
          />
        )
      }
    >
      <PptxSlideContent slide={deck?.slides[safeIndex]} slideNumber={safeIndex + 1} />
    </Lightbox>
  );
}
