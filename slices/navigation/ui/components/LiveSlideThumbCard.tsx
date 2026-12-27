/**
 * @module slices/navigation/ui/components/LiveSlideThumbCard
 * @description Miniatura 16:9 clicável representando um slide da apresentação ao vivo na faixa inferior.
 */

import { Film } from '@ui/components/ui/icons';
import type { BackgroundLayer, SlideItem } from '@cordis/core';
import { extractMediaIdFromSrc, getMediaThumbUrl } from '@slices/media/ui/services/media-urls';
import { Card } from '@ui/components/ui/card';
import { Surface } from '@ui/components/ui/surface';
import type { ProjectorDisplayConfig } from '../../contracts/projector-contracts';
import { sanitizeSlideLines } from '../../contracts/text-sanitizer';

/**
 * Propriedades do card de miniatura 16:9 na faixa inferior de slides ao vivo.
 */
interface LiveSlideThumbCardProps {
  slide: SlideItem;
  slideIndex: number;
  label: string;
  isActive: boolean;
  cardWidthPx: number;
  background: BackgroundLayer;
  config: ProjectorDisplayConfig;
  onSelect: (slideIndex: number) => void;
}

function SlideCardBackground({ background }: { background: BackgroundLayer }) {
  if (background.type === 'image') {
    const mediaId = extractMediaIdFromSrc(background.source);
    const imgSrc = mediaId ? getMediaThumbUrl(mediaId) : background.source;
    return (
      <img
        src={imgSrc}
        alt=""
        loading="lazy"
        decoding="async"
        style={{ transform: 'translateZ(0)', backfaceVisibility: 'hidden' }}
        className="absolute inset-0 h-full w-full object-cover opacity-80"
      />
    );
  }
  if (background.type === 'video') {
    return (
      <Surface tone="canvas" className="absolute inset-0 flex items-center justify-center">
        <Film className="h-5 w-5 text-hover" strokeWidth={1.5} />
      </Surface>
    );
  }
  return <div className="absolute inset-0" style={{ backgroundColor: background.source }} />;
}

/**
 * Renderiza uma miniatura 16:9 fiel do slide ao vivo sem instanciar decodificadores `<video>`.
 */
export function LiveSlideThumbCard({
  slide,
  slideIndex,
  label,
  isActive,
  cardWidthPx,
  background,
  config,
  onSelect,
}: LiveSlideThumbCardProps) {
  const cleanLines = sanitizeSlideLines(slide.content);
  const cleanSecondary = slide.secondaryContent ? sanitizeSlideLines(slide.secondaryContent) : [];

  return (
    <Card
      variant={isActive ? 'positive' : 'default'}
      dimmed={isActive ? false : 'soft'}
      shadow={isActive ? 'lg' : 'none'}
      padding="none"
      interactive
      data-live-slide-index={slideIndex}
      title={`Projetar slide ${label}`}
      aria-current={isActive ? 'true' : undefined}
      onClick={() => onSelect(slideIndex)}
      style={{ width: `${cardWidthPx}px` }}
      className={
        isActive
          ? 'group relative z-10 flex shrink-0 -translate-y-1.5 scale-[1.06] flex-col overflow-hidden text-left'
          : 'group relative flex shrink-0 translate-y-0 scale-100 flex-col overflow-hidden text-left hover:-translate-y-0.5 hover:scale-[1.02]'
      }
    >
      <Surface
        tone="canvas"
        padding="none"
        overflow="hidden"
        className="relative flex aspect-video w-full items-center justify-center text-center"
      >
        <Surface
          tone="canvas-subtle"
          textSize="2xs"
          mono
          weight="medium"
          radius="full"
          padding="px-xs"
          className="pointer-events-none absolute top-1 left-1 z-20 flex h-4 items-center"
        >
          <span className="tabular-nums">{label}</span>
        </Surface>

        {slide.imageUrl ? (
          <img
            src={slide.imageUrl}
            alt={`Slide ${label}`}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        ) : (
          <>
            <SlideCardBackground background={background} />
            <div
              style={{
                fontFamily: config.fontFamily,
                color: config.textColor,
                textShadow: config.textShadow,
              }}
              className="relative z-10 flex max-h-full w-full flex-col items-center justify-center gap-0.5 overflow-hidden px-2 py-1 text-3xs font-semibold leading-tight"
            >
              {cleanLines.slice(0, 4).map((line, lineIdx) => (
                <p key={`${line}-${lineIdx}`} className="w-full truncate">
                  {line}
                </p>
              ))}
              {cleanSecondary.length > 0 && (
                <p className="w-full truncate text-3xs font-normal opacity-80">{cleanSecondary[0]}</p>
              )}
            </div>
          </>
        )}
      </Surface>
    </Card>
  );
}
