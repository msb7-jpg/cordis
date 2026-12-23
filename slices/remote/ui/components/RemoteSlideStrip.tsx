/**
 * @module slices/remote/ui/components/RemoteSlideStrip
 * @description Faixa horizontal compartilhada de miniaturas de slides para os controles remotos móveis.
 */

import type { ActionCommand, SlideItem } from '@cordis/core';
import { Badge } from '@ui/components/ui/badge';
import { Card } from '@ui/components/ui/card';

/**
 * Propriedades da faixa de miniaturas dos controles remotos.
 */
interface RemoteSlideStripProps {
  slides: SlideItem[];
  activeSlideIndex: number;
  liveBadgeLabel?: string;
  dispatch: (command: ActionCommand) => void;
}

/**
 * Renderiza a lista horizontal com snap para salto direto entre slides no celular.
 */
export function RemoteSlideStrip({
  slides,
  activeSlideIndex,
  liveBadgeLabel = 'NO AR',
  dispatch,
}: RemoteSlideStripProps) {
  if (slides.length === 0) return null;

  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-mono text-caption uppercase text-muted-foreground">
        Slides ({activeSlideIndex + 1}/{slides.length})
      </span>
      <div className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-2">
        {slides.map((slide, index) => {
          const isActive = activeSlideIndex === index;
          return (
            <Card
              key={index}
              variant={isActive ? 'positive' : 'default'}
              padding="sm"
              interactive
              onClick={() => dispatch({ type: 'NAV_GOTO', slideIndex: index })}
              className="w-44 shrink-0 snap-center text-left"
            >
              <div className="mb-1 flex items-center justify-between text-2xs">
                <span className="font-semibold text-foreground-soft">Slide {index + 1}</span>
                {isActive && (
                  <Badge variant="positive" size="xs">
                    {liveBadgeLabel}
                  </Badge>
                )}
              </div>
              {slide.imageUrl ? (
                <img
                  src={slide.imageUrl}
                  alt={`Slide ${index + 1}`}
                  className="aspect-video w-full rounded bg-scrim object-contain"
                />
              ) : (
                <p className="line-clamp-3 text-caption leading-snug text-foreground-secondary">
                  {slide.content.join(' ')}
                </p>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
