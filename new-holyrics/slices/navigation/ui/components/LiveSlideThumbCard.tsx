/**
 * @module slices/navigation/ui/components/LiveSlideThumbCard
 * @description Miniatura 16:9 clicável representando um slide da apresentação ao vivo na faixa inferior.
 */

import { Film } from 'lucide-react';
import type { BackgroundLayer, SlideItem } from '@lumen/core';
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
    return (
      <img
        src={background.source}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover opacity-80"
      />
    );
  }
  if (background.type === 'video') {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-zinc-900 via-zinc-950 to-black">
        <Film className="h-5 w-5 text-zinc-700" strokeWidth={1.5} />
      </div>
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
    <button
      type="button"
      data-live-slide-index={slideIndex}
      title={`Projetar slide ${label}`}
      aria-current={isActive ? 'true' : undefined}
      onClick={() => onSelect(slideIndex)}
      style={{ width: `${cardWidthPx}px` }}
      className={`group relative flex shrink-0 flex-col overflow-hidden rounded-md border text-left transition select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
        isActive
          ? 'border-emerald-500 ring-2 ring-emerald-500/60 bg-zinc-900'
          : 'border-zinc-800 bg-zinc-900/60 hover:border-zinc-600'
      }`}
    >
      <div className="relative aspect-video w-full overflow-hidden bg-black flex items-center justify-center p-2 text-center">
        {slide.imageUrl ? (
          <img
            src={slide.imageUrl}
            alt={`Slide ${label}`}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-contain bg-black"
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
              className="relative z-10 flex max-h-full w-full flex-col items-center justify-center gap-0.5 overflow-hidden text-[10px] font-semibold leading-tight"
            >
              {cleanLines.slice(0, 4).map((line, lineIdx) => (
                <p key={`${line}-${lineIdx}`} className="w-full truncate">
                  {line}
                </p>
              ))}
              {cleanSecondary.length > 0 && (
                <p className="w-full truncate text-[9px] font-normal opacity-80">{cleanSecondary[0]}</p>
              )}
            </div>
          </>
        )}
      </div>

      <div
        className={`flex h-5 items-center justify-center px-1.5 font-mono text-[10px] font-medium ${
          isActive ? 'bg-emerald-950/70 text-emerald-300' : 'bg-zinc-950/90 text-zinc-400 group-hover:text-zinc-200'
        }`}
      >
        {label}
      </div>
    </button>
  );
}
