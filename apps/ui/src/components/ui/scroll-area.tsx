/**
 * @module ui/components/ui/scroll-area
 * @description Área de rolagem estilizada com barra nativa GPU (zero loop rAF do Radix) mantendo a API `ScrollArea`.
 */

import type { HTMLAttributes, Ref } from 'react';
import { cn } from '@ui/lib/utils';

/** Propriedades da primitiva `ScrollArea`. */
export interface ScrollAreaProps extends HTMLAttributes<HTMLDivElement> {
  viewportRef?: Ref<HTMLDivElement>;
  orientation?: 'vertical' | 'horizontal' | 'both';
  /** Mantido para compatibilidade de API com chamadas anteriores do Radix ScrollArea. */
  type?: 'auto' | 'always' | 'scroll' | 'hover';
}

const OVERFLOW_CLASS_BY_ORIENTATION = {
  vertical: 'overflow-y-auto overflow-x-hidden',
  horizontal: 'overflow-x-auto overflow-y-hidden',
  both: 'overflow-auto',
} as const;

/**
 * Container com barra de rolagem estilizada via CSS nativo (sem polling `requestAnimationFrame` em JS).
 */
function ScrollArea({
  className,
  children,
  type: _type,
  viewportRef,
  orientation = 'vertical',
  ...props
}: ScrollAreaProps) {
  return (
    <div data-slot="scroll-area" className={cn('relative flex flex-col overflow-hidden', className)} {...props}>
      <div
        ref={viewportRef}
        data-slot="scroll-area-viewport"
        className={cn(
          'size-full min-h-0 min-w-0 flex-1 rounded-[inherit] outline-none focus-visible:outline-1 focus-visible:ring-1 focus-visible:ring-border-focus',
          OVERFLOW_CLASS_BY_ORIENTATION[orientation],
        )}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Placeholder compatível para `ScrollBar` (a barra é estilizada nativamente via CSS no `index.css`).
 */
function ScrollBar({
  className: _className,
  orientation: _orientation,
}: HTMLAttributes<HTMLDivElement> & { orientation?: 'vertical' | 'horizontal' }) {
  return null;
}

export { ScrollArea, ScrollBar };
