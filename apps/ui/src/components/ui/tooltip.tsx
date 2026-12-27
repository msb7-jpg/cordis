/**
 * @module ui/components/ui/tooltip
 * @description Primitiva de Tooltip baseada no shadcn/ui (Radix Tooltip) com seta e detecção automática de colisão.
 */

import type { ComponentProps } from 'react';
import { Tooltip as TooltipPrimitive } from 'radix-ui';
import { cn } from '@ui/lib/utils';

/**
 * Provedor global de configuração para instâncias de `Tooltip`.
 */
function TooltipProvider({ delayDuration = 0, ...props }: ComponentProps<typeof TooltipPrimitive.Provider>) {
  return <TooltipPrimitive.Provider data-slot="tooltip-provider" delayDuration={delayDuration} {...props} />;
}

/**
 * Raiz de estado de um tooltip Radix.
 */
function Tooltip({ ...props }: ComponentProps<typeof TooltipPrimitive.Root>) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />;
}

/**
 * Elemento gatilho que abre o tooltip ao receber hover ou foco.
 */
function TooltipTrigger({ ...props }: ComponentProps<typeof TooltipPrimitive.Trigger>) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />;
}

/**
 * Conteúdo flutuante do tooltip renderizado em portal com seta apontando para o gatilho.
 */
function TooltipContent({
  className,
  sideOffset = 6,
  collisionPadding = 8,
  children,
  ...props
}: ComponentProps<typeof TooltipPrimitive.Content>) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        data-slot="tooltip-content"
        data-testid="cordis-tooltip"
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        className={cn(
          'glass-liquid z-[9999] w-fit max-w-72 origin-(--radix-tooltip-content-transform-origin) rounded-lg border px-3 py-1.5 text-center text-caption font-medium text-balance text-foreground',
          className,
        )}
        {...props}
      >
        {children}
        <TooltipPrimitive.Arrow asChild width={12} height={6} className="z-[9999]">
          <svg viewBox="0 0 12 6" className="glass-liquid-arrow">
            {/* Bloco de preenchimento que invade 2px para cobrir a borda da caixa do tooltip */}
            <polygon points="-0.5,-2 12.5,-2 12,0 6,6 0,0" />
            {/* Contorno em V fiel à borda do tooltip */}
            <path d="M0 0L6 6L12 0" />
          </svg>
        </TooltipPrimitive.Arrow>
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  );
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
