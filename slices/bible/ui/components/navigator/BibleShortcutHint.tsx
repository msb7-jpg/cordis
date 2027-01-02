/**
 * @module slices/bible/ui/components/BibleShortcutHint
 * @description Legenda reutilizável de atalho de teclado (`Kbd` + rótulo) no `BibleStudioModal`.
 */

import { Kbd } from '@ui/components/ui/kbd';

interface BibleShortcutHintProps {
  shortcut: string;
  label: string;
}

/**
 * Renderiza um par compacto de tecla (`Kbd`) e descrição.
 */
export function BibleShortcutHint({ shortcut, label }: BibleShortcutHintProps) {
  return (
    <span className="flex items-center gap-1">
      <Kbd variant="recessed" size="xs">
        {shortcut}
      </Kbd>
      <span>{label}</span>
    </span>
  );
}
