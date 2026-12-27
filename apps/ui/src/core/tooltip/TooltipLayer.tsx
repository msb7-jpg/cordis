/**
 * @module ui/core/tooltip/TooltipLayer
 * @description Camada global de tooltips em portal usando shadcn/ui Tooltip (Radix) com seta e detecção de colisão.
 */

import type { CSSProperties } from 'react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@ui/components/ui/tooltip';
import { useGlobalTooltip } from '../hooks/useGlobalTooltip';

/**
 * Propriedades da camada global de tooltips em portal.
 */
interface TooltipLayerProps {
  delayMs?: number;
}

/**
 * Camada única montada na raiz da aplicação que converte atributos `title` nativos
 * em tooltips shadcn/Radix com seta indicadora e cálculo automático de posição.
 *
 * @param props - Configuração de atraso antes de exibir o tooltip.
 * @returns Tooltip posicionado em portal ou `null` quando inativo.
 */
export function TooltipLayer(props: TooltipLayerProps) {
  const active = useGlobalTooltip(props.delayMs ?? 450);
  if (!active) return null;

  const { anchorRect, text } = active;
  const anchorStyle = {
    '--tooltip-anchor-top': `${anchorRect.top}px`,
    '--tooltip-anchor-left': `${anchorRect.left}px`,
    '--tooltip-anchor-width': `${anchorRect.width}px`,
    '--tooltip-anchor-height': `${anchorRect.height}px`,
  } as CSSProperties;

  return (
    <TooltipProvider delayDuration={0}>
      <Tooltip open>
        <TooltipTrigger asChild>
          <span
            aria-hidden="true"
            className="pointer-events-none fixed top-(--tooltip-anchor-top) left-(--tooltip-anchor-left) z-[9998] h-(--tooltip-anchor-height) w-(--tooltip-anchor-width)"
            style={anchorStyle}
          />
        </TooltipTrigger>
        <TooltipContent side="top" sideOffset={8} collisionPadding={8} className="pointer-events-none">
          {text}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
