/**
 * @module slices/remote/ui/components/AdjacentSlidePeekCard
 * @description Card 16:9 de prévia lateral (peek) exibindo imagem/arte real do slide sem instanciar `<video>`.
 */

import type { BackgroundLayer, SlideItem } from '@cordis/core';
import { Film } from '@ui/components/ui/icons';
import { extractMediaIdFromSrc, getMediaThumbUrl } from '@slices/media/ui/services/media-urls';
import { FrostBorderOverlay } from '@slices/navigation/ui/components/FrostBorderOverlay';
import { sanitizeSlideLines } from '@slices/navigation/contracts/text-sanitizer';
import { Card } from '@ui/components/ui/card';
import { Surface } from '@ui/components/ui/surface';

/** Propriedades do card de prévia lateral no carrossel remoto. */
interface AdjacentSlidePeekCardProps {
  slide: SlideItem;
  slideIndex: number;
  isFrozen?: boolean;
  background: BackgroundLayer;
  onSelect: () => void;
}

function SlidePeekBackground({ background }: { background: BackgroundLayer }) {
  if (background.type === 'image') {
    const mediaId = extractMediaIdFromSrc(background.source);
    const imgSrc = mediaId ? getMediaThumbUrl(mediaId) : background.source;
    return (
      <img
        src={imgSrc}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover"
      />
    );
  }
  if (background.type === 'video') {
    return (
      <Surface tone="canvas" className="absolute inset-0 flex items-center justify-center">
        <Film className="h-6 w-6 text-hover" strokeWidth={1.5} />
      </Surface>
    );
  }
  return <Surface tone="canvas" className="absolute inset-0" />;
}

/**
 * Renderiza miniatura 16:9 fiel do slide adjacente usando imagem real ou fundo do tema atual.
 */
export function AdjacentSlidePeekCard({
  slide,
  slideIndex,
  isFrozen = false,
  background,
  onSelect,
}: AdjacentSlidePeekCardProps) {
  const cleanLines = sanitizeSlideLines(slide.content);
  const label = String(slideIndex + 1).padStart(2, '0');

  return (
    <Card
      variant="default"
      padding="none"
      interactive
      onClick={onSelect}
      aria-label={isFrozen ? `Ir para slide ${slideIndex + 1} (congelado)` : `Ir para slide ${slideIndex + 1}`}
      data-frozen={isFrozen ? 'true' : 'false'}
      className="relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden text-center"
    >
      <Surface
        tone="canvas-subtle"
        textSize="2xs"
        mono
        weight="medium"
        radius="full"
        padding="px-xs"
        className="pointer-events-none absolute top-2 left-2 z-20 flex h-5 items-center"
      >
        <span className="tabular-nums">{label}</span>
      </Surface>

      {isFrozen && <FrostBorderOverlay isFrozen />}

      {slide.imageUrl ? (
        <img
          src={slide.imageUrl}
          alt={`Prévia do slide ${slideIndex + 1}`}
          className="h-full w-full bg-scrim object-contain"
        />
      ) : (
        <>
          <SlidePeekBackground background={background} />
          <Surface
            tone="scrim-soft"
            padding="md"
            className="relative z-10 flex h-full w-full flex-col items-center justify-center text-center"
          >
            <p className="line-clamp-4 whitespace-pre-line text-xs font-semibold leading-snug text-foreground-strong drop-shadow-md">
              {cleanLines.join('\n')}
            </p>
            {slide.reference && (
              <span className="mt-1.5 font-mono text-2xs uppercase tracking-wider text-foreground-soft drop-shadow">
                {slide.reference}
              </span>
            )}
          </Surface>
        </>
      )}
    </Card>
  );
}
