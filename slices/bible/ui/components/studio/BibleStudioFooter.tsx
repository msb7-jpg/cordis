/**
 * @module slices/bible/ui/components/BibleStudioFooter
 * @description Rodapé de ações do `BibleStudioModal` com atalhos sutis à esquerda e `+ Roteiro` / `Projetar` à direita.
 */

import { Plus, Tv } from '@ui/components/ui/icons';
import { Button } from '@ui/components/ui/button';
import { ModalFooter } from '@ui/components/ui/modal';
import { useBibleStudioContext } from '../../context/BibleStudioContext';
import { BibleShortcutHint } from '../navigator/BibleShortcutHint';

/**
 * Exibe atalhos de teclado discretos e as ações decisivas (`+ Roteiro` e `Projetar`) no rodapé do modal bíblico.
 */
export function BibleStudioFooter() {
  const { reading, actions } = useBibleStudioContext();
  const { currentLookup: lookup, range, targetReferenceLabel } = reading;
  const selectedRange = range.selectedRange;
  const projectLabel =
    selectedRange && selectedRange.start < selectedRange.end
      ? `Projetar ${selectedRange.start}–${selectedRange.end}`
      : 'Projetar';

  return (
    <ModalFooter className="justify-between">
      <div className="hidden items-center gap-3 text-2xs text-subtle-foreground sm:flex">
        <BibleShortcutHint shortcut="Shift+Clique" label="Intervalo X–Y" />
        <BibleShortcutHint shortcut="Duplo clique" label="Projetar" />
        <BibleShortcutHint shortcut="Esc" label="Fechar" />
      </div>
      <div className="flex items-center gap-2">
        <Button size="sm" variant="ghost" disabled={!lookup} onClick={actions.handleAddSelectionToLiturgy}>
          <Plus className="h-3.5 w-3.5" />
          <span>Roteiro · {targetReferenceLabel}</span>
        </Button>
        <Button size="sm" variant="default" disabled={!lookup} onClick={actions.handleProjectSelection}>
          <Tv className="h-3.5 w-3.5" />
          <span>{projectLabel}</span>
        </Button>
      </div>
    </ModalFooter>
  );
}
