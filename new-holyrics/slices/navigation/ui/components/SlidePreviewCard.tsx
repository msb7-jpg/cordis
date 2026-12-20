/**
 * @module slices/navigation/ui/components/SlidePreviewCard
 * @description Card padronizado de pré-visualização de slides 16:9 (Slate Pro Studio Refined).
 */

import { Badge } from '@ui/components/ui/badge';
import { Card } from '@ui/components/ui/card';
import { LiveIndicator } from '@ui/components/ui/live-indicator';
import { Surface } from '@ui/components/ui/surface';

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
  /** Variante visual: compact (grades 2 colunas) ou detailed (lista ampliada). */
  variant?: 'compact' | 'detailed';
  /** Callback de clique simples. */
  onClick?: () => void;
  /** Callback de duplo clique. */
  onDoubleClick?: () => void;
  /** Classes CSS adicionais. */
  className?: string;
}

interface ResolvedSlideCardProps {
  slideNumber: number;
  lines: string[];
  imageUrl?: string;
  backgroundThumbUrl?: string;
  isLive: boolean;
  isFocused: boolean;
  cardVariant: 'positive' | 'active' | 'default';
  isInteractive: boolean;
  className: string;
  onClick?: () => void;
  onDoubleClick?: () => void;
}

function DetailedSlideCard(props: ResolvedSlideCardProps) {
  const badgeVariant = props.isLive ? 'positive' : props.isFocused ? 'secondary' : 'default';
  return (
    <Card
      variant={props.cardVariant}
      padding="md"
      gap="sm"
      interactive={props.isInteractive}
      onClick={props.onClick}
      onDoubleClick={props.onDoubleClick}
      className={`relative flex flex-col ${props.className}`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Badge variant={badgeVariant} size="xs">
            SLIDE {String(props.slideNumber).padStart(2, '0')}
          </Badge>
          {props.isLive && <LiveIndicator variant="icon" />}
        </div>
        <span className="font-mono text-caption text-muted-foreground">Clique para Projetar</span>
      </div>

      {props.imageUrl ? (
        <Surface tone="canvas" border="all" radius="lg" overflow="hidden">
          <img
            src={props.imageUrl}
            alt={`Slide ${props.slideNumber}`}
            loading="lazy"
            decoding="async"
            className="max-h-56 w-full object-contain"
          />
        </Surface>
      ) : (
        <Surface
          tone="canvas-subtle"
          border="all"
          radius="lg"
          padding="md"
          overflow="hidden"
          className="relative flex aspect-video w-full items-center justify-center text-center"
        >
          {props.backgroundThumbUrl && (
            <img
              src={props.backgroundThumbUrl}
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover opacity-45"
            />
          )}
          <div className="relative z-10 text-sm font-semibold text-foreground-strong">
            {props.lines.map((line, lineIdx) => (
              <p key={lineIdx}>{line}</p>
            ))}
          </div>
        </Surface>
      )}
    </Card>
  );
}

function CompactSlideCard(props: ResolvedSlideCardProps) {
  return (
    <Card
      variant={props.cardVariant}
      padding="none"
      interactive={props.isInteractive}
      onClick={props.onClick}
      onDoubleClick={props.onDoubleClick}
      className={`group relative flex flex-col overflow-hidden ${props.className}`}
    >
      <Surface tone="canvas-subtle" textSize="2xs" padding="x-sm" className="flex items-center justify-between">
        <span className="font-mono font-medium tabular-nums text-foreground-soft">
          Slide {String(props.slideNumber).padStart(2, '0')}
        </span>
        {props.isLive && <LiveIndicator variant="icon" />}
        {!props.isLive && props.isFocused && (
          <Badge variant="secondary" size="xs">
            FOCADO
          </Badge>
        )}
      </Surface>

      <Surface
        tone="canvas"
        padding="sm"
        overflow="hidden"
        className="relative flex aspect-video w-full items-center justify-center text-center"
      >
        {props.backgroundThumbUrl && (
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
            className="relative z-10 h-full w-full object-contain"
          />
        ) : (
          <div className="relative z-10 line-clamp-4 text-caption font-medium leading-snug text-foreground">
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
  variant = 'compact',
  onClick,
  onDoubleClick,
  className = '',
}: SlidePreviewCardProps) {
  const resolved: ResolvedSlideCardProps = {
    slideNumber,
    lines,
    imageUrl,
    backgroundThumbUrl,
    isLive,
    isFocused,
    cardVariant: isLive ? 'positive' : isFocused ? 'active' : 'default',
    isInteractive: Boolean(onClick || onDoubleClick),
    className,
    onClick,
    onDoubleClick,
  };

  return variant === 'detailed' ? <DetailedSlideCard {...resolved} /> : <CompactSlideCard {...resolved} />;
}
