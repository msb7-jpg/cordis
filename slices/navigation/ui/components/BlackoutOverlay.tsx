/**
 * @module slices/navigation/ui/components/BlackoutOverlay
 * @description Overlay radial animado borders-to-center para o modo Blackout do projetor, exibindo pill central apenas no preview do operador.
 */

import type { RefObject } from 'react';
import { Badge } from '@ui/components/ui/badge';

/**
 * Propriedades do overlay visual de Blackout.
 */
interface BlackoutOverlayProps {
  overlayRef: RefObject<HTMLDivElement | null>;
  isBlackout: boolean;
  isFullyBlackedOut: boolean;
  isPreview: boolean;
}

/**
 * Renderiza a máscara radial de blackout e, exclusivamente no preview do operador após o término da animação, o selo central `BLACKOUT ATIVO`.
 */
export function BlackoutOverlay({ overlayRef, isBlackout, isFullyBlackedOut, isPreview }: BlackoutOverlayProps) {
  return (
    <>
      <div
        ref={overlayRef}
        data-testid="blackout-overlay"
        data-blackout={isBlackout ? 'true' : 'false'}
        aria-hidden="true"
        className="cordis-blackout-overlay pointer-events-none absolute inset-0 z-40"
      />
      {isPreview && isFullyBlackedOut && (
        <div className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center">
          <Badge variant="destructive" size="xs">
            BLACKOUT ATIVO
          </Badge>
        </div>
      )}
    </>
  );
}
