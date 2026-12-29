/**
 * @module ui/components/ui/motion/layout-grid-item
 * @description Wrapper de item de grade com animação suave de reposicionamento (`layout="position"`).
 */

import type { ReactNode } from 'react';
import { m } from 'motion/react';
import { STUDIO_EASE } from './tokens';

/** Propriedades do item de grade com reposicionamento suave. */
export interface LayoutGridItemProps {
  layoutKey: string;
  children: ReactNode;
  className?: string;
}

/**
 * Anima apenas `transform` ao adicionar, remover ou reorganizar células em grades unificadas.
 */
export function LayoutGridItem({ layoutKey, children, className = '' }: LayoutGridItemProps) {
  return (
    <m.div
      layout="position"
      layoutId={layoutKey}
      transition={{ duration: 0.16, ease: STUDIO_EASE }}
      className={className}
    >
      {children}
    </m.div>
  );
}
