import { createPortal } from 'react-dom';
import { cn } from '@ui/lib/utils';
import { useGlobalTooltip } from '@ui/core/hooks/useGlobalTooltip';

const VIEWPORT_MARGIN_PX = 8;
const TOOLTIP_GAP_PX = 8;
const ESTIMATED_HEIGHT_PX = 30;
const ESTIMATED_MAX_WIDTH_PX = 280;

function computeTooltipPosition(anchorRect: DOMRect): { top: number; left: number; transform: string } {
  const centerX = anchorRect.left + anchorRect.width / 2;
  const halfWidth = ESTIMATED_MAX_WIDTH_PX / 2;
  const minLeft = VIEWPORT_MARGIN_PX + halfWidth;
  const maxLeft = Math.max(minLeft, window.innerWidth - VIEWPORT_MARGIN_PX - halfWidth);
  const clampedLeft = Math.min(Math.max(centerX, minLeft), maxLeft);

  const showBelow = anchorRect.top < ESTIMATED_HEIGHT_PX + TOOLTIP_GAP_PX + VIEWPORT_MARGIN_PX;
  const top = showBelow ? anchorRect.bottom + TOOLTIP_GAP_PX : anchorRect.top - TOOLTIP_GAP_PX;
  const transform = showBelow ? 'translate(-50%, 0)' : 'translate(-50%, -100%)';

  return { top, left: clampedLeft, transform };
}

/**
 * Propriedades visuais do balão de tooltip renderizado em portal.
 */
interface TooltipBubbleProps {
  text: string;
  anchorRect: DOMRect;
  className?: string;
}

/**
 * Balão de tooltip padronizado (Slate Pro Studio) sempre renderizado acima de modais e diálogos.
 */
function TooltipBubble({ text, anchorRect, className }: TooltipBubbleProps) {
  if (typeof document === 'undefined') return null;
  const pos = computeTooltipPosition(anchorRect);

  return createPortal(
    <div
      role="tooltip"
      data-slot="tooltip"
      data-testid="cordis-tooltip"
      style={{ top: pos.top, left: pos.left, transform: pos.transform }}
      className={cn(
        'pointer-events-none fixed z-[9999] max-w-70 rounded-md border border-border-strong bg-elevated/95 px-2.5 py-1.5 text-center text-caption leading-snug text-foreground shadow-xl shadow-scrim/60 backdrop-blur-md',
        className,
      )}
    >
      {text}
    </div>,
    document.body,
  );
}

/**
 * Propriedades da camada global de tooltips em portal.
 */
export interface TooltipLayerProps {
  delayMs?: number;
}

/**
 * Camada única montada na raiz da aplicação que converte atributos `title` nativos
 * em tooltips modernos em portal com delay de hover, garantindo z-index acima de modais.
 */
export function TooltipLayer({ delayMs = 450 }: TooltipLayerProps) {
  const active = useGlobalTooltip(delayMs);
  if (!active) return null;
  return <TooltipBubble text={active.text} anchorRect={active.anchorRect} />;
}
