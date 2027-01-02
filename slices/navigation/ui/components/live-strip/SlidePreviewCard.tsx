/**
 * @module slices/navigation/ui/components/SlidePreviewCard
 * @description Card padronizado de pré-visualização de slides 16:9 (Slate Pro Studio Refined).
 */

import { Card } from '@ui/components/ui/card';
import { Surface } from '@ui/components/ui/surface';
import { FrozenIndicatorIcon } from '@ui/components/ui/frozen-indicator-icon';

/**
 * Propriedades do card padronizado de pré-visualização de slide 16:9.
 */
interface SlidePreviewCardProps {
  /** Número do slide (base 1). */
  slideNumber: number;
  /** Linhas de texto do slide. */
  lines?: string[];
  /** URL da imagem renderizada do slide (ex.: PPTX/PDF). */
  imageUrl?: string;
  /** URL da thumbnail de fundo (imagem ou poster de vídeo). */
  backgroundThumbUrl?: string;
  /** Indica se este slide está ao vivo no telão. */
  isLive?: boolean;
  /** Indica se este slide está focado no workspace. */
  isFocused?: boolean;
  /** Indica se este slide contém o quadro congelado no telão. */
  isFrozen?: boolean;
  /** Suaviza visualmente o card quando outro slide está ao vivo. */
  isDimmed?: boolean;
  /** Variante visual: compact (grades 2 colunas) ou detailed (lista ampliada). */
  variant?: 'compact' | 'detailed';
  /** Callback de clique simples. */
  onClick?: () => void;
  /** Callback de duplo clique. */
  onDoubleClick?: () => void;
  /** Callback de menu de contexto (botão direito). */
  onContextMenu?: (event: React.MouseEvent) => void;
}

interface ResolvedSlideCardProps {
  slideNumber: number;
  lines: string[];
  imageUrl?: string;
  backgroundThumbUrl?: string;
  cardVariant: 'positive' | 'active' | 'default';
  isDimmed: boolean;
  isFrozen: boolean;
  isInteractive: boolean;
  className: string;
  onClick?: () => void;
  onDoubleClick?: () => void;
  onContextMenu?: (event: React.MouseEvent) => void;
}

function SlideIndexPill({ slideNumber }: { slideNumber: number }) {
  return (
    <Surface
      tone="canvas-subtle"
      textSize="2xs"
      mono
      weight="medium"
      radius="full"
      padding="px-xs"
      className="pointer-events-none absolute top-1.5 left-1.5 z-20 flex h-4 items-center"
    >
      <span className="tabular-nums">{String(slideNumber).padStart(2, '0')}</span>
    </Surface>
  );
}

function DetailedSlideCard(props: ResolvedSlideCardProps) {
  return (
    <Card
      variant={props.cardVariant}
      dimmed={props.isDimmed ? 'soft' : false}
      padding="none"
      interactive={props.isInteractive}
      onClick={props.onClick}
      onDoubleClick={props.onDoubleClick}
      onContextMenu={props.onContextMenu}
      className={`group relative overflow-hidden ${props.className}`}
    >
      <SlideIndexPill slideNumber={props.slideNumber} />
      {props.isFrozen && (
        <div className="pointer-events-none absolute top-1.5 right-1.5 z-20">
          <FrozenIndicatorIcon className="h-3 w-3" />
        </div>
      )}

      <Surface
        tone="canvas"
        padding="none"
        overflow="hidden"
        className="relative flex aspect-video w-full items-center justify-center text-center"
      >
        {props.imageUrl ? (
          <img
            src={props.imageUrl}
            alt={`Slide ${props.slideNumber}`}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        ) : (
          <>
            {props.backgroundThumbUrl && (
              <img
                src={props.backgroundThumbUrl}
                alt=""
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover opacity-50"
              />
            )}
            <div className="relative z-10 px-4 py-3 text-sm font-semibold text-foreground-strong">
              {props.lines.map((line, lineIdx) => (
                <p key={lineIdx}>{line}</p>
              ))}
            </div>
          </>
        )}
      </Surface>
    </Card>
  );
}

function CompactSlideCard(props: ResolvedSlideCardProps) {
  return (
    <Card
      variant={props.cardVariant}
      dimmed={props.isDimmed ? 'soft' : false}
      padding="none"
      interactive={props.isInteractive}
      onClick={props.onClick}
      onDoubleClick={props.onDoubleClick}
      onContextMenu={props.onContextMenu}
      className={`group relative overflow-hidden ${props.className}`}
    >
      <SlideIndexPill slideNumber={props.slideNumber} />
      {props.isFrozen && (
        <div className="pointer-events-none absolute top-1.5 right-1.5 z-20">
          <FrozenIndicatorIcon className="h-3 w-3" />
        </div>
      )}

      <Surface
        tone="canvas"
        padding="none"
        overflow="hidden"
        className="relative flex aspect-video w-full items-center justify-center text-center"
      >
        {props.backgroundThumbUrl && !props.imageUrl && (
          <img
            src={props.backgroundThumbUrl}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover opacity-50"
          />
        )}
        {props.imageUrl ? (
          <img
            src={props.imageUrl}
            alt={`Slide ${props.slideNumber}`}
            loading="lazy"
            decoding="async"
            className="relative z-10 h-full w-full object-cover"
          />
        ) : (
          <div
            className={
              props.lines.length > 6
                ? 'relative z-10 px-3 py-2 text-3xs font-medium leading-tight text-foreground'
                : props.lines.length > 4
                  ? 'relative z-10 px-3 py-2 text-2xs font-medium leading-tight text-foreground'
                  : 'relative z-10 px-3 py-2 text-caption font-medium leading-snug text-foreground'
            }
          >
            {props.lines.map((line, lineIdx) => (
              <p key={lineIdx}>{line}</p>
            ))}
          </div>
        )}
      </Surface>
    </Card>
  );
}

/**
 * Card padronizado de pré-visualização de slide 16:9.
 */
export function SlidePreviewCard({
  slideNumber,
  lines = [],
  imageUrl,
  backgroundThumbUrl,
  isLive = false,
  isFocused = false,
  isFrozen = false,
  isDimmed = false,
  variant = 'compact',
  onClick,
  onDoubleClick,
  onContextMenu,
}: SlidePreviewCardProps) {
  const resolved: ResolvedSlideCardProps = {
    slideNumber,
    lines,
    imageUrl,
    backgroundThumbUrl,
    cardVariant: isLive ? 'positive' : isFocused ? 'active' : 'default',
    isDimmed,
    isFrozen,
    isInteractive: Boolean(onClick || onDoubleClick),
    className: '',
    onClick,
    onDoubleClick,
    onContextMenu,
  };

  return variant === 'detailed' ? <DetailedSlideCard {...resolved} /> : <CompactSlideCard {...resolved} />;
}
