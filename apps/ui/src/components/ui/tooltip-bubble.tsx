import { createPortal } from 'react-dom';
import { m } from 'motion/react';
import { cn } from '@ui/lib/utils';
import { OVERLAY_OFFSET_PX, STUDIO_TRANSITION } from './motion/tokens';

const VIEWPORT_MARGIN_PX = 8;
const TOOLTIP_GAP_PX = 8;
const ESTIMATED_HEIGHT_PX = 30;
const ESTIMATED_MAX_WIDTH_PX = 280;

function computeTooltipPosition(anchorRect: DOMRect): {
  top: number;
  left: number;
  transform: string;
  showBelow: boolean;
} {
  const centerX = anchorRect.left + anchorRect.width / 2;
  const halfWidth = ESTIMATED_MAX_WIDTH_PX / 2;
  const minLeft = VIEWPORT_MARGIN_PX + halfWidth;
  const maxLeft = Math.max(minLeft, window.innerWidth - VIEWPORT_MARGIN_PX - halfWidth);
  const clampedLeft = Math.min(Math.max(centerX, minLeft), maxLeft);

  const showBelow = anchorRect.top < ESTIMATED_HEIGHT_PX + TOOLTIP_GAP_PX + VIEWPORT_MARGIN_PX;
  const top = showBelow ? anchorRect.bottom + TOOLTIP_GAP_PX : anchorRect.top - TOOLTIP_GAP_PX;
  const transform = showBelow ? 'translate(-50%, 0)' : 'translate(-50%, -100%)';

  return { top, left: clampedLeft, transform, showBelow };
}

/**
 * Propriedades do balão de tooltip renderizado em portal.
 */
export interface TooltipBubbleProps {
  text: string;
  anchorRect: DOMRect;
  className?: string;
}

/**
 * Balão de tooltip padronizado (Slate Pro Studio) sempre renderizado acima de modais e diálogos.
 */
export function TooltipBubble({ text, anchorRect, className }: TooltipBubbleProps) {
  if (typeof document === 'undefined') return null;
  const pos = computeTooltipPosition(anchorRect);
  const entryOffsetY = pos.showBelow ? -OVERLAY_OFFSET_PX.subtle : OVERLAY_OFFSET_PX.subtle;

  return createPortal(
    <div
      style={{ top: pos.top, left: pos.left, transform: pos.transform }}
      className="pointer-events-none fixed z-[9999]"
    >
      <m.div
        role="tooltip"
        data-slot="tooltip"
        data-testid="cordis-tooltip"
        initial={{ opacity: 0, y: entryOffsetY, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: entryOffsetY * 0.5, scale: 0.98 }}
        transition={STUDIO_TRANSITION.micro}
        className={cn(
          'max-w-70 rounded-md border border-border-strong bg-elevated/95 px-2.5 py-1.5 text-center text-caption leading-snug text-foreground shadow-xl shadow-scrim/60 backdrop-blur-md',
          className,
        )}
      >
        {text}
      </m.div>
    </div>,
    document.body,
  );
}
