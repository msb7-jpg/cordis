import { useEffect, type ReactNode } from 'react';
import { AnimatePresence, MotionGlobalConfig, m, useReducedMotion } from 'motion/react';
import { X } from '@ui/components/ui/icons';
import { cn } from '@ui/lib/utils';
import { Button } from './button';
import { STUDIO_EASE_IN, STUDIO_TRANSITION } from './motion/tokens';

const ESCAPE_KEYS = new Set(['Escape']);
const EXIT_EASE = [0.32, 0.72, 0, 1] as const;
const DEFAULT_ASPECT_RATIO = 16 / 9;
const ORIGIN_RADIUS_PX = 8;
const TARGET_RADIUS_PX = 20;
const COMPACT_MAX_WIDTH = 440;
const COMPACT_MAX_HEIGHT = 180;
const COMPACT_RADIUS_PX = 16;

export type LightboxSize = 'full' | 'compact';

interface FrameRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface TransformState {
  x: number;
  y: number;
  scale: number;
  clipPath: string;
}

function computeTargetRect(aspectRatio?: number, size: LightboxSize = 'full'): FrameRect {
  const viewportWidth = typeof window === 'undefined' ? 1280 : window.innerWidth;
  const viewportHeight = typeof window === 'undefined' ? 720 : window.innerHeight;
  const maxWidth = size === 'compact' ? Math.min(viewportWidth * 0.9, COMPACT_MAX_WIDTH) : viewportWidth * 0.86;
  const maxHeight = size === 'compact' ? Math.min(viewportHeight * 0.6, COMPACT_MAX_HEIGHT) : viewportHeight * 0.8;
  const defaultRatio = size === 'compact' ? COMPACT_MAX_WIDTH / COMPACT_MAX_HEIGHT : DEFAULT_ASPECT_RATIO;
  const ratio = aspectRatio && Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : defaultRatio;

  let width = maxWidth;
  let height = width / ratio;
  if (height > maxHeight) {
    height = maxHeight;
    width = height * ratio;
  }

  return {
    left: Math.round((viewportWidth - width) / 2),
    top: Math.round((viewportHeight - height) / 2),
    width: Math.round(width),
    height: Math.round(height),
  };
}

function measureOriginRect(originSelector?: string): FrameRect | null {
  if (!originSelector || typeof document === 'undefined') return null;
  const element = document.querySelector(originSelector);
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
}

function computeOriginTransform(origin: FrameRect, target: FrameRect): TransformState {
  const originCenterX = origin.left + origin.width / 2;
  const originCenterY = origin.top + origin.height / 2;
  const targetCenterX = target.left + target.width / 2;
  const targetCenterY = target.top + target.height / 2;
  const scale = Math.max(origin.width / target.width, origin.height / target.height);
  const cropX = Math.max(0, (target.width - origin.width / scale) / 2);
  const cropY = Math.max(0, (target.height - origin.height / scale) / 2);
  const radius = ORIGIN_RADIUS_PX / scale;

  return {
    x: originCenterX - targetCenterX,
    y: originCenterY - targetCenterY,
    scale,
    clipPath: `inset(${cropY.toFixed(1)}px ${cropX.toFixed(1)}px ${cropY.toFixed(1)}px ${cropX.toFixed(1)}px round ${radius.toFixed(1)}px)`,
  };
}

function buildTargetTransform(targetRadius: number): TransformState {
  return {
    x: 0,
    y: 0,
    scale: 1,
    clipPath: `inset(0px 0px 0px 0px round ${targetRadius}px)`,
  };
}

function buildFallbackTransform(targetRadius: number): TransformState {
  return {
    x: 0,
    y: 0,
    scale: 0.92,
    clipPath: `inset(0px 0px 0px 0px round ${targetRadius}px)`,
  };
}

export interface LightboxProps {
  isOpen: boolean;
  onClose: () => void;
  originSelector?: string;
  aspectRatio?: number;
  size?: LightboxSize;
  title?: ReactNode;
  action?: ReactNode;
  closeLabel?: string;
  testId?: string;
  className?: string;
  onOpenComplete?: () => void;
  children: ReactNode;
}

/**
 * Lightbox em tela cheia sem bordas com transição FLIP spring GPU-composited
 * (`transform` + `clip-path`, sem reflow de `width`/`height`) inspirada em `ui-layouts/media-modal`.
 */
export function Lightbox({
  isOpen,
  onClose,
  originSelector,
  aspectRatio,
  size = 'full',
  title,
  action,
  closeLabel = 'Fechar visualização',
  testId,
  className,
  onOpenComplete,
  children,
}: LightboxProps) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (ESCAPE_KEYS.has(event.key)) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !onOpenComplete) return;
    if (MotionGlobalConfig.skipAnimations || prefersReducedMotion) {
      onOpenComplete();
    }
  }, [isOpen, onOpenComplete, prefersReducedMotion]);

  const targetRadius = size === 'compact' ? COMPACT_RADIUS_PX : TARGET_RADIUS_PX;
  const targetRect = computeTargetRect(aspectRatio, size);
  const originRect = isOpen ? measureOriginRect(originSelector) : null;
  const startTransform = originRect
    ? computeOriginTransform(originRect, targetRect)
    : buildFallbackTransform(targetRadius);
  const targetTransform = buildTargetTransform(targetRadius);
  const exitTransition = {
    duration: 0.2,
    ease: EXIT_EASE,
    opacity: { duration: 0.08, delay: 0.13, ease: STUDIO_EASE_IN },
  };
  const scrimExitTransition = { duration: 0.2, ease: EXIT_EASE };
  const chromeExitTransition = { duration: 0.09, ease: STUDIO_EASE_IN };

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <m.div
          key="lightbox-scrim"
          role="dialog"
          aria-modal="true"
          data-slot="lightbox"
          data-testid={testId}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: STUDIO_TRANSITION.overlayIn }}
          exit={{ opacity: 0, transition: scrimExitTransition }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-scrim/90 select-none"
        />
      )}

      {isOpen && (
        <m.div
          key={originSelector ?? 'lightbox-media'}
          data-slot="lightbox-media"
          style={targetRect}
          initial={{ ...startTransform, opacity: originRect ? 1 : 0 }}
          animate={{ ...targetTransform, opacity: 1, transition: STUDIO_TRANSITION.mediaModalSpring }}
          exit={{ ...startTransform, opacity: 0, transition: exitTransition }}
          onAnimationComplete={() => {
            if (isOpen) onOpenComplete?.();
          }}
          onClick={event => event.stopPropagation()}
          className={cn('fixed z-50 overflow-hidden bg-canvas will-change-[transform,clip-path]', className)}
        >
          {children}
        </m.div>
      )}

      {isOpen && (
        <m.div
          key="lightbox-chrome"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: STUDIO_TRANSITION.fast }}
          exit={{ opacity: 0, transition: chromeExitTransition }}
          className="pointer-events-none fixed inset-0 z-50 select-none"
        >
          <Button
            variant="overlay"
            size="icon-lg"
            onClick={event => {
              event.stopPropagation();
              onClose();
            }}
            aria-label={closeLabel}
            title="Fechar (Esc)"
            className="pointer-events-auto fixed top-4 right-4 rounded-full"
          >
            <X className="h-5 w-5" />
          </Button>

          {(title || action) && (
            <div
              onClick={event => event.stopPropagation()}
              className="pointer-events-auto fixed inset-x-0 bottom-0 flex items-center justify-between gap-4 px-6 py-4"
            >
              <div className="min-w-0 truncate text-xs font-medium text-foreground-soft drop-shadow">{title}</div>
              {action && <div className="shrink-0">{action}</div>}
            </div>
          )}
        </m.div>
      )}
    </AnimatePresence>
  );
}
