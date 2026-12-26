/**
 * @module ui/core/tooltip/TooltipLayer
 * @description Camada global de tooltips em portal (Slate Pro Studio) sempre renderizados acima de modais e diálogos.
 */

import { OverlayPresence } from '@ui/components/ui/motion/presence-primitives';
import { TooltipBubble } from '@ui/components/ui/tooltip-bubble';
import { useGlobalTooltip } from '../hooks/useGlobalTooltip';

/**
 * Propriedades da camada global de tooltips em portal.
 */
interface TooltipLayerProps {
  delayMs?: number;
}

/**
 * Camada única montada na raiz da aplicação que converte atributos `title` nativos
 * em tooltips modernos em portal com delay de hover, garantindo z-index acima de modais.
 *
 * @param props - Configuração de atraso antes de exibir o tooltip.
 * @returns Balão de tooltip em portal ou `null` quando inativo.
 */
export function TooltipLayer(props: TooltipLayerProps) {
  const active = useGlobalTooltip(props.delayMs ?? 450);
  return (
    <OverlayPresence isOpen={active !== null} contentKey={active?.text ?? 'tooltip'} anchor="none">
      {active && <TooltipBubble text={active.text} anchorRect={active.anchorRect} />}
    </OverlayPresence>
  );
}
