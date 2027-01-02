/**
 * @module slices/stage/ui/components/StageTabLayout
 * @description Layout compartilhado para as abas do modal de palco (Palco, Cronômetro e Alertas), garantindo ritmo vertical e barra de ação alinhada.
 */

import type { ReactNode } from 'react';
import { Surface } from '@ui/components/ui/surface';

/**
 * Propriedades do layout unificado de abas do controle de palco.
 */
interface StageTabLayoutProps {
  children: ReactNode;
  secondaryActions?: ReactNode;
  primaryAction: ReactNode;
}

/**
 * Estrutura consistente com conteúdo organizado acima e barra de ação fixada na base à direita.
 */
export function StageTabLayout({ children, secondaryActions, primaryAction }: StageTabLayoutProps) {
  return (
    <div className="flex flex-col text-xs">
      <div className="flex flex-col gap-4">{children}</div>
      <Surface border="top" padding="t-md" gap="md" className="mt-5 flex flex-wrap items-center justify-between">
        <div className="flex flex-wrap items-center gap-2">{secondaryActions}</div>
        <div className="flex shrink-0 items-center gap-2">{primaryAction}</div>
      </Surface>
    </div>
  );
}
