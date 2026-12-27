import type { ReactNode } from 'react';
import { m } from 'motion/react';
import { cn } from '@ui/lib/utils';
import { STUDIO_EASE, STUDIO_TRANSITION } from './tokens';

/**
 * Retângulo bidimensional na viewport utilizado pelo holofote do tour.
 */
export interface TourSpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
  radius?: number;
}

/**
 * Coordenadas finais do cartão flutuante do tour.
 */
export interface TourCardPosition {
  top: number;
  left: number;
}

/**
 * Lado do cartão onde o ponteiro de seta é exibido apontando para o alvo.
 */
export type TourArrowSide = 'none' | 'top' | 'bottom' | 'left' | 'right';

const SPOTLIGHT_SPRING = {
  type: 'spring' as const,
  stiffness: 340,
  damping: 34,
  mass: 0.85,
};

const CARD_TRAVEL_SPRING = {
  type: 'spring' as const,
  stiffness: 300,
  damping: 30,
  mass: 0.9,
};

const GENIE_MORPH_TRANSITION = {
  duration: 0.42,
  ease: STUDIO_EASE,
};

function AnimatedCutoutRect({ rect, strokeOnly = false }: { rect: TourSpotlightRect; strokeOnly?: boolean }) {
  const radius = rect.radius ?? 12;
  const center = {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
    width: 0,
    height: 0,
    rx: radius,
    ry: radius,
  };
  const target = {
    x: rect.left,
    y: rect.top,
    width: rect.width,
    height: rect.height,
    rx: radius,
    ry: radius,
  };

  if (strokeOnly) {
    return (
      <m.rect
        initial={{ ...center, opacity: 0 }}
        animate={{ ...target, opacity: 1 }}
        transition={SPOTLIGHT_SPRING}
        fill="none"
        stroke="var(--color-border-focus)"
        strokeWidth="1.5"
      />
    );
  }

  return <m.rect initial={center} animate={target} transition={SPOTLIGHT_SPRING} fill="var(--color-scrim)" />;
}

export interface TourSpotlightBackdropProps {
  /** Retângulo do elemento em destaque ou nulo para passos centralizados sem recorte. */
  targetRect: TourSpotlightRect | null;
  /** Segundo recorte opcional (ex.: área de efeito no preview ou menu suspenso aberto). */
  secondaryRect?: TourSpotlightRect | null;
  /** Dimensões atuais da viewport para manter o SVG sincronizado em redimensionamentos. */
  viewportWidth: number;
  viewportHeight: number;
  /** Permite clicar livremente no app (fora dos recortes) sem bloquear interações. */
  allowOutsideInteraction?: boolean;
  /** Chamado ao clicar na área escurecida quando não é um passo interativo. */
  onBackdropClick?: () => void;
}

/**
 * Máscara translúcida com até dois recortes SVG animados que deslizam suavemente
 * e mantêm os cliques dentro da área destacada totalmente funcionais.
 */
export function TourSpotlightBackdrop({
  targetRect,
  secondaryRect = null,
  viewportWidth,
  viewportHeight,
  allowOutsideInteraction = false,
  onBackdropClick,
}: TourSpotlightBackdropProps) {
  const hasTarget = targetRect !== null;
  const hasSecondary = secondaryRect !== null;

  return (
    <>
      <m.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={STUDIO_TRANSITION.overlayIn}
        className="pointer-events-none fixed inset-0 z-40"
      >
        <svg
          className="h-full w-full"
          viewBox={`0 0 ${viewportWidth} ${viewportHeight}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <mask id="cordis-tour-spotlight-mask">
              <rect x="0" y="0" width={viewportWidth} height={viewportHeight} fill="var(--color-foreground-strong)" />
              {hasTarget && <AnimatedCutoutRect rect={targetRect} />}
              {hasSecondary && <AnimatedCutoutRect rect={secondaryRect} />}
            </mask>
          </defs>

          <rect
            x="0"
            y="0"
            width={viewportWidth}
            height={viewportHeight}
            fill="var(--color-backdrop)"
            mask="url(#cordis-tour-spotlight-mask)"
          />

          {hasTarget && <AnimatedCutoutRect rect={targetRect} strokeOnly />}
          {hasSecondary && <AnimatedCutoutRect rect={secondaryRect} strokeOnly />}
        </svg>
      </m.div>

      {/* Bloqueadores invisíveis ao redor do recorte principal evitam fechar menus abertos ao clicar fora */}
      {!allowOutsideInteraction &&
        !hasSecondary &&
        (hasTarget ? (
          <div className="pointer-events-none fixed inset-0 z-40" aria-hidden="true">
            <div
              className="pointer-events-auto fixed top-0 right-0 left-0"
              style={{ height: Math.max(0, targetRect.top) }}
              onClick={onBackdropClick}
            />
            <div
              className="pointer-events-auto fixed right-0 bottom-0 left-0"
              style={{ top: Math.max(0, targetRect.top + targetRect.height) }}
              onClick={onBackdropClick}
            />
            <div
              className="pointer-events-auto fixed left-0"
              style={{
                top: Math.max(0, targetRect.top),
                width: Math.max(0, targetRect.left),
                height: Math.max(0, targetRect.height),
              }}
              onClick={onBackdropClick}
            />
            <div
              className="pointer-events-auto fixed right-0"
              style={{
                top: Math.max(0, targetRect.top),
                left: Math.max(0, targetRect.left + targetRect.width),
                height: Math.max(0, targetRect.height),
              }}
              onClick={onBackdropClick}
            />
          </div>
        ) : (
          <div className="fixed inset-0 z-40" onClick={onBackdropClick} aria-hidden="true" />
        ))}
    </>
  );
}

function TourArrowPointer({ side }: { side: TourArrowSide }) {
  if (side === 'none') return null;

  const positionClass =
    side === 'top'
      ? '-top-2 left-1/2 -translate-x-1/2'
      : side === 'bottom'
        ? '-bottom-2 left-1/2 -translate-x-1/2 rotate-180'
        : side === 'left'
          ? '-left-2 top-1/2 -translate-y-1/2 -rotate-90'
          : '-right-2 top-1/2 -translate-y-1/2 rotate-90';

  return (
    <svg
      aria-hidden="true"
      width="16"
      height="8"
      viewBox="0 0 16 8"
      className={cn('pointer-events-none absolute z-10', positionClass)}
    >
      <path d="M0 8 L8 0 L16 8 Z" fill="var(--color-elevated)" />
      <path d="M0 8 L8 0 L16 8" fill="none" stroke="var(--color-border-strong)" strokeWidth="1" />
    </svg>
  );
}

export interface TourCardFrameProps {
  /** Identificador único da etapa atual para disparar o morph estilo macOS Genie. */
  stepKey: string;
  /** Direção do movimento para dar inclinação física sutil ao morph. */
  direction: 'next' | 'prev' | 'init';
  /** Coordenadas de destino do cartão na viewport. */
  position: TourCardPosition;
  /** Origem de transformação apontando na direção do elemento destacado. */
  transformOrigin: string;
  /** Lado onde o ponteiro de seta aponta para o alvo destacado. */
  arrowSide?: TourArrowSide;
  /** Título acessível do diálogo. */
  ariaLabel: string;
  /** Define se o diálogo bloqueia foco fora dele (`false` em passos interativos). */
  isModal: boolean;
  /** Classes adicionais de largura máxima. */
  className?: string;
  /** Conteúdo interno do cartão. */
  children: ReactNode;
}

/**
 * Moldura flutuante do cartão do tour com deslocamento em spring contínuo,
 * efeito suave inspirado no Genie do macOS e seta indicadora opcional.
 */
export function TourCardFrame({
  stepKey,
  direction,
  position,
  transformOrigin,
  arrowSide = 'none',
  ariaLabel,
  isModal,
  className,
  children,
}: TourCardFrameProps) {
  const isInit = direction === 'init';
  const genieSkew = isInit ? 0 : arrowSide === 'none' ? 0 : direction === 'next' ? -1.5 : 1.5;

  return (
    <m.div
      role="dialog"
      aria-modal={isModal}
      aria-label={ariaLabel}
      data-testid="tour-dialog"
      initial={{ opacity: 0, x: position.left, y: position.top + 14, scale: 0.94 }}
      animate={{
        opacity: 1,
        x: position.left,
        y: position.top,
        scale: 1,
      }}
      exit={{ opacity: 0, scale: 0.92, transition: STUDIO_TRANSITION.overlayOut }}
      transition={{
        x: CARD_TRAVEL_SPRING,
        y: CARD_TRAVEL_SPRING,
        opacity: STUDIO_TRANSITION.overlayIn,
        scale: CARD_TRAVEL_SPRING,
      }}
      className={cn('fixed top-0 left-0 z-50 w-105 max-w-[calc(100vw-2rem)] will-change-transform', className)}
    >
      <m.div
        key={stepKey}
        initial={{
          opacity: isInit ? 1 : 0.9,
          scaleX: isInit ? 0.96 : 0.95,
          scaleY: isInit ? 0.96 : 0.94,
          skewX: genieSkew,
        }}
        animate={{
          opacity: 1,
          scaleX: 1,
          scaleY: 1,
          skewX: 0,
        }}
        transition={GENIE_MORPH_TRANSITION}
        style={{ transformOrigin }}
        className="relative will-change-transform"
      >
        <TourArrowPointer side={arrowSide} />
        <m.div
          key={`content-${stepKey}`}
          initial={{ opacity: 0, y: direction === 'prev' ? -4 : 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: STUDIO_EASE }}
        >
          {children}
        </m.div>
      </m.div>
    </m.div>
  );
}

export interface TourProgressDotsProps {
  items: readonly { id: string; title: string }[];
  currentIndex: number;
  onSelect: (index: number) => void;
}

/**
 * Indicador interativo de progresso do tour com pílula deslizante GPU-composited.
 */
export function TourProgressDots({ items, currentIndex, onSelect }: TourProgressDotsProps) {
  return (
    <div
      className="flex shrink-0 items-center gap-1.5"
      role="tablist"
      aria-label={`Etapa ${currentIndex + 1} de ${items.length}`}
    >
      {items.map((item, index) => {
        const isCurrent = index === currentIndex;
        const isPast = index < currentIndex;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isCurrent}
            aria-label={`Ir para etapa ${index + 1}: ${item.title}`}
            onClick={() => onSelect(index)}
            className="flex h-5 cursor-pointer items-center px-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-border-focus"
          >
            <m.span
              animate={{
                scaleX: isCurrent ? 2.33 : 1,
                opacity: isCurrent ? 1 : isPast ? 0.65 : 0.25,
              }}
              transition={STUDIO_TRANSITION.tabSpring}
              className="block h-1.5 w-1.5 origin-center rounded-full bg-accent will-change-transform"
            />
          </button>
        );
      })}
      <span className="ml-1.5 font-mono text-2xs text-muted-foreground tabular-nums">
        {currentIndex + 1}/{items.length}
      </span>
    </div>
  );
}
