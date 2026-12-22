/**
 * @module slices/bible/ui/components/BibleStudioFooter
 * @description Rodapé do `BibleStudioModal` com status ao vivo e atalhos de teclado.
 */

import { ModalFooter } from '@ui/components/ui/modal';
import { BibleShortcutHint } from './BibleShortcutHint';

/**
 * Exibe a passagem projetada ao vivo com botões Anterior/Próximo e legenda de atalhos.
 */
export function BibleStudioFooter() {
  return (
    <ModalFooter className="justify-between">
      <div className="hidden items-center gap-3 text-2xs text-subtle-foreground sm:flex">
        <BibleShortcutHint shortcut="Shift+Clique" label="Intervalo X–Y" />
        <BibleShortcutHint shortcut="Duplo clique" label="Projetar" />
        <BibleShortcutHint shortcut="Esc" label="Fechar" />
      </div>
    </ModalFooter>
  );
}
