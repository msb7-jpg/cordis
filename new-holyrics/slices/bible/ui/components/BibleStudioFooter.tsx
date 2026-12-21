/**
 * @module slices/bible/ui/components/BibleStudioFooter
 * @description Rodapé do `BibleStudioModal` com status ao vivo e atalhos de teclado.
 */

import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ActionCommand, ScreenState } from '@lumen/core';
import { Button } from '@ui/components/ui/button';
import { Label } from '@ui/components/ui/label';
import { LiveIndicator } from '@ui/components/ui/live-indicator';
import { ModalFooter } from '@ui/components/ui/modal';
import { BibleShortcutHint } from './BibleShortcutHint';

interface BibleStudioFooterProps {
  state: ScreenState;
  dispatch: (command: ActionCommand) => void;
}

/**
 * Exibe a passagem projetada ao vivo com botões Anterior/Próximo e legenda de atalhos.
 */
export function BibleStudioFooter({ state, dispatch }: BibleStudioFooterProps) {
  return (
    <ModalFooter className="justify-between">
      <div className="flex min-w-0 items-center gap-2">
        {state.mode === 'BIBLE' ? (
          <>
            <LiveIndicator />
            <span className="truncate font-mono text-xs text-live-foreground">
              {state.foreground.reference || state.foreground.title}
            </span>
            <Button
              size="icon-xs"
              variant="secondary"
              aria-label="Versículo anterior ao vivo"
              onClick={() => dispatch({ type: 'NAV_PREV' })}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="icon-xs"
              variant="secondary"
              aria-label="Próximo versículo ao vivo"
              onClick={() => dispatch({ type: 'NAV_NEXT' })}
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </>
        ) : (
          <Label size="caption" tone="muted">
            Nenhuma passagem no ar
          </Label>
        )}
      </div>

      <div className="hidden items-center gap-3 text-2xs text-subtle-foreground sm:flex">
        <BibleShortcutHint shortcut="Shift+Clique" label="Intervalo X–Y" />
        <BibleShortcutHint shortcut="Duplo clique" label="Projetar" />
        <BibleShortcutHint shortcut="Esc" label="Fechar" />
      </div>
    </ModalFooter>
  );
}
