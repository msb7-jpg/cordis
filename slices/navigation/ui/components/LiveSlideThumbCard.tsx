/**
 * @module slices/navigation/ui/components/LiveSlideThumbCard
 * @description Miniatura 16:9 clicável representando um slide da apresentação ao vivo na faixa inferior com renderização 1:1 de `ForegroundTextDisplay`.
 */

import { useSignal } from '@preact/signals-react';
import { Film } from '@ui/components/ui/icons';
import type { BackgroundLayer, MasterMode, SlideItem } from '@cordis/core';
import { extractMediaIdFromSrc, getMediaThumbUrl } from '@slices/media/ui/services/media-urls';
import { Card } from '@ui/components/ui/card';
import { Surface } from '@ui/components/ui/surface';
import { ForegroundTextDisplay } from './ForegroundTextDisplay';
import { FrostBorderOverlay } from './FrostBorderOverlay';
import type { ProjectorDisplayConfig } from '../../contracts/projector-contracts';

/**
 * Propriedades do card de miniatura 16:9 na faixa inferior de slides ao vivo.
 */
interface LiveSlideThumbCardProps {
  slide: SlideItem;
  slideIndex: number;
  mode: MasterMode;
  title?: string;
  label: string;
  isActive: boolean;
  isFrozen?: boolean;
  cardWidthPx: number;
  background: BackgroundLayer;
  config: ProjectorDisplayConfig;
  onSelect: (slideIndex: number) => void;
}

const LEGIBILITY_SCRIM =
  'radial-gradient(ellipse at center, rgba(0,0,0,0.52) 0%, rgba(0,0,0,0.34) 65%, rgba(0,0,0,0.58) 100%)';

function SlideCardBackground({ background }: { background: BackgroundLayer }) {
  const failedThumbSrc = useSignal<string | null>(null);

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
        className="absolute inset-0 h-full w-full object-cover"
      />
    );
  }
  if (background.type === 'video') {
    const mediaId = extractMediaIdFromSrc(background.source);
    const thumbSrc = mediaId ? getMediaThumbUrl(mediaId) : null;
    if (thumbSrc && failedThumbSrc.value !== thumbSrc) {
      return (
        <img
          src={thumbSrc}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => {
            failedThumbSrc.value = thumbSrc;
          }}
          style={{ transform: 'translateZ(0)', backfaceVisibility: 'hidden' }}
          className="absolute inset-0 h-full w-full object-cover"
        />
      );
    }
    return (
      <Surface tone="canvas" className="absolute inset-0 flex items-center justify-center">
        <Film className="h-5 w-5 text-hover" strokeWidth={1.5} />
      </Surface>
    );
  }
  return <div className="absolute inset-0" style={{ backgroundColor: background.source }} />;
}

/**
 * Renderiza uma miniatura fiel (1:1 com `ForegroundTextDisplay` na resolução configurada) sem instanciar `<video>`.
 */
export function LiveSlideThumbCard({
  slide,
  slideIndex,
  mode,
  title = '',
  label,
  isActive,
  isFrozen = false,
  cardWidthPx,
  background,
  config,
  onSelect,
}: LiveSlideThumbCardProps) {
  const stageWidth = config.resolution.width;
  const stageHeight = config.resolution.height;
  const scale = Math.max(0.01, (cardWidthPx - 2) / stageWidth);
  const showScrim = mode !== 'MEDIA' && mode !== 'EMPTY' && background.type !== 'color' && slide.content.length > 0;

  return (
    <Card
      variant={isActive ? 'positive' : 'default'}
      dimmed={isActive || isFrozen ? false : 'soft'}
      padding="none"
      interactive
      data-live-slide-index={slideIndex}
      data-frozen={isFrozen ? 'true' : 'false'}
      title={isFrozen ? `Slide ${label} (congelado)` : `Projetar slide ${label}`}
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

        <FrostBorderOverlay isFrozen={isFrozen} />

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
            {showScrim && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10"
                style={{ background: LEGIBILITY_SCRIM }}
              />
            )}
            <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
              <div
                style={{
                  width: `${stageWidth}px`,
                  height: `${stageHeight}px`,
                  transform: `translateZ(0) scale(${scale})`,
                  transformOrigin: 'top left',
                  backfaceVisibility: 'hidden',
                }}
              >
                <ForegroundTextDisplay
                  foreground={{
                    title,
                    content: slide.content,
                    secondaryContent: slide.secondaryContent,
                    reference: slide.reference,
                    secondaryReference: slide.secondaryReference,
                    slideIndex,
                    totalSlides: 1,
                  }}
                  mode={mode}
                  config={config}
                  isPreview={false}
                />
              </div>
            </div>
          </>
        )}
      </Surface>
    </Card>
  );
}
