import { useEffect, type ReactNode } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { X } from '@ui/components/ui/icons';
import { cn } from '@ui/lib/utils';
import { Button } from './button';
import { STUDIO_EASE_IN, STUDIO_TRANSITION } from './motion/tokens';

const ESCAPE_KEYS = new Set(['Escape']);
const DEFAULT_ASPECT_RATIO = 16 / 9;
const ORIGIN_RADIUS_PX = 8;
const TARGET_RADIUS_PX = 20;

interface FrameRect {
  left: number;
  top: number;
  width: number;
  height: number;
  borderRadius: number;
}

function computeTargetRect(aspectRatio?: number): FrameRect {
  const viewportWidth = typeof window === 'undefined' ? 1280 : window.innerWidth;
  const viewportHeight = typeof window === 'undefined' ? 720 : window.innerHeight;
  const maxWidth = viewportWidth * 0.86;
  const maxHeight = viewportHeight * 0.8;
  const ratio = aspectRatio && Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : DEFAULT_ASPECT_RATIO;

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
    borderRadius: TARGET_RADIUS_PX,
  };
}

function measureOriginRect(originSelector?: string): FrameRect | null {
  if (!originSelector || typeof document === 'undefined') return null;
  const element = document.querySelector(originSelector);
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  return {
    left: Math.round(rect.left),
    top: Math.round(rect.top),
    width: Math.round(rect.width),
    height: Math.round(rect.height),
    borderRadius: ORIGIN_RADIUS_PX,
  };
}

function buildFallbackRect(target: FrameRect): FrameRect {
  const scale = 0.92;
  const width = Math.round(target.width * scale);
  const height = Math.round(target.height * scale);
  return {
    left: Math.round(target.left + (target.width - width) / 2),
    top: Math.round(target.top + (target.height - height) / 2),
    width,
    height,
    borderRadius: TARGET_RADIUS_PX,
  };
}

export interface LightboxProps {
  isOpen: boolean;
  onClose: () => void;
  originSelector?: string;
  aspectRatio?: number;
  title?: ReactNode;
  action?: ReactNode;
  closeLabel?: string;
  testId?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Lightbox em tela cheia sem bordas com transição FLIP spring (`ui-layouts/media-modal`)
 * em camada `fixed` independente — evita clipping de containers com scroll, telas pretas no
 * fechamento e distorção de proporção. Sem `backdrop-filter` animado para fluidez no WebView/Tauri.
 */
export function Lightbox({
  isOpen,
  onClose,
  originSelector,
  aspectRatio,
  title,
  action,
  closeLabel = 'Fechar visualização',
  testId,
  className,
  children,
}: LightboxProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (ESCAPE_KEYS.has(event.key)) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const targetRect = computeTargetRect(aspectRatio);
  const originRect = isOpen ? measureOriginRect(originSelector) : null;
  const startRect = originRect ?? buildFallbackRect(targetRect);
  const exitTransition = {
    ...STUDIO_TRANSITION.mediaModalSpring,
    opacity: { duration: 0.14, delay: 0.14, ease: STUDIO_EASE_IN },
  };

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
          exit={{ opacity: 0, transition: STUDIO_TRANSITION.overlayOut }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-scrim/90 select-none"
        />
      )}

      {isOpen && (
        <m.div
          key={originSelector ?? 'lightbox-media'}
          data-slot="lightbox-media"
          initial={{ ...startRect, opacity: originRect ? 1 : 0 }}
          animate={{ ...targetRect, opacity: 1, transition: STUDIO_TRANSITION.mediaModalSpring }}
          exit={{ ...startRect, opacity: 0, transition: exitTransition }}
          onClick={event => event.stopPropagation()}
          className={cn('fixed z-50 overflow-hidden bg-canvas will-change-[left,top,width,height]', className)}
        >
          {children}
        </m.div>
      )}

      {isOpen && (
        <m.div
          key="lightbox-chrome"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: STUDIO_TRANSITION.fast }}
          exit={{ opacity: 0, transition: STUDIO_TRANSITION.overlayOut }}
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
