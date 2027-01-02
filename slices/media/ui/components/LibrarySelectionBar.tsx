/**
 * @module slices/media/ui/components/LibrarySelectionBar
 * @description Faixa compacta colapsável exibindo a contagem de itens selecionados e ação para limpar a seleção.
 */

import { Button } from '@ui/components/ui/button';
import { X } from '@ui/components/ui/icons';
import { CollapsibleRegion } from '@ui/components/ui/motion/presence-primitives';
import { Surface } from '@ui/components/ui/surface';

/** Propriedades da barra compacta de contagem de seleção da biblioteca. */
export interface LibrarySelectionBarProps {
  /** Quantidade de itens atualmente selecionados. */
  selectedCount: number;
  /** Limpa a seleção atual. */
  onClearSelection: () => void;
}

/**
 * Renderiza uma barra horizontal discreta abaixo da toolbar quando há itens selecionados.
 */
export function LibrarySelectionBar({ selectedCount, onClearSelection }: LibrarySelectionBarProps) {
  const label = selectedCount === 1 ? '1 item selecionado' : `${selectedCount} itens selecionados`;

  return (
    <CollapsibleRegion isOpen={selectedCount > 0} className="shrink-0">
      <Surface
        tone="elevated"
        border="bottom"
        padding="px-sm"
        gap="sm"
        data-testid="library-selection-bar"
        className="flex h-7 items-center justify-between"
      >
        <span className="min-w-0 truncate text-2xs font-medium tabular-nums text-foreground">{label}</span>
        <Button variant="ghost" size="xs" onClick={onClearSelection} aria-label="Limpar seleção" className="shrink-0">
          <X className="h-3 w-3" />
          <span>Limpar</span>
        </Button>
      </Surface>
    </CollapsibleRegion>
  );
}
