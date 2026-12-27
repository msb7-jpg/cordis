/**
 * @module slices/navigation/ui/components/FrostBorderOverlay
 * @description Overlay animado de geada e cristais dendríticos nas bordas do preview quando a projeção está congelada.
 */

import { useFrostBorderOverlay } from '../hooks/useFrostBorderOverlay';

/**
 * Propriedades do overlay visual de borda congelada.
 */
interface FrostBorderOverlayProps {
  isFrozen: boolean;
}

/**
 * Renderiza cristais de gelo procedurais nas bordas mantendo o centro totalmente nítido.
 */
export function FrostBorderOverlay({ isFrozen }: FrostBorderOverlayProps) {
  const { containerRef, canvasRef } = useFrostBorderOverlay(isFrozen);

  return (
    <div
      ref={containerRef}
      data-testid="frost-border-overlay"
      data-frozen={isFrozen ? 'true' : 'false'}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
    >
      <div className="cordis-frost-vignette absolute inset-0" />
      <div className="cordis-frost-rim absolute inset-0" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
