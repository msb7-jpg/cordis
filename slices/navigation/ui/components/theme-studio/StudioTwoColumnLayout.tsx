/**
 * @module slices/navigation/ui/components/theme-studio/StudioTwoColumnLayout
 * @description Shell reutilizável de 2 colunas com prévia fixa à esquerda e painel rolável à direita para modais de tema e legenda.
 */

import type { ReactNode } from 'react';
import { ScrollArea } from '@ui/components/ui/scroll-area';
import { Separator } from '@ui/components/ui/separator';

/** Propriedades do layout compartilhado de 2 colunas para modais de estúdio. */
interface StudioTwoColumnLayoutProps {
  /** Prévia fixa exibida permanentemente na coluna esquerda. */
  preview: ReactNode;
  /** Controles exibidos e roláveis na coluna direita. */
  controls: ReactNode;
}

/**
 * Renderiza grade responsiva mantendo o preview ancorado à esquerda enquanto apenas os controles rolam à direita.
 */
export function StudioTwoColumnLayout({ preview, controls }: StudioTwoColumnLayoutProps) {
  return (
    <div className="grid h-full min-h-0 grid-cols-1 gap-4 text-xs lg:grid-cols-[minmax(0,1.25fr)_auto_minmax(0,1fr)] lg:gap-0">
      <div className="flex min-w-0 flex-col justify-start p-5 lg:pr-5">{preview}</div>
      <Separator orientation="vertical" tone="subtle" className="hidden lg:block" />
      <ScrollArea className="min-h-0 min-w-0">
        <div className="flex flex-col gap-5 p-5 lg:pl-5">{controls}</div>
      </ScrollArea>
    </div>
  );
}
