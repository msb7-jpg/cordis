/**
 * @module ui/components/ui/virtualized-rows
 * @description Primitiva reutilizável para renderizar apenas linhas visíveis de uma lista ou grade virtualizada.
 */

import type { ReactNode } from 'react';
import type { VirtualRowItem } from '@ui/core/hooks/useFixedRowVirtualizer';

/** Propriedades da primitiva `VirtualizedRows`. */
export interface VirtualizedRowsProps {
  /** Altura total em pixels do conteúdo virtualizado. */
  totalSize: number;
  /** Lista de linhas atualmente visíveis retornada por `useFixedRowVirtualizer`. */
  virtualItems: VirtualRowItem[];
  /** Função de renderização para cada linha visível. */
  renderRow: (virtualRow: VirtualRowItem) => ReactNode;
  /** Classes adicionais no contêiner interno. */
  className?: string;
}

/**
 * Posiciona somente as linhas visíveis usando `translateY`, evitando reflows e animações de layout no scroll.
 */
export function VirtualizedRows({ totalSize, virtualItems, renderRow, className = '' }: VirtualizedRowsProps) {
  return (
    <div style={{ height: `${totalSize}px`, width: '100%', position: 'relative' }} className={className}>
      {virtualItems.map(virtualRow => (
        <div
          key={virtualRow.index}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            transform: `translateY(${virtualRow.start}px)`,
          }}
        >
          {renderRow(virtualRow)}
        </div>
      ))}
    </div>
  );
}
