/**
 * @module slices/liturgy/ui/hooks/useLiturgyMarquee
 * @description Wrapper de seleção múltipla (Marquee rubber-band) com confirmação detalhada de exclusão em lote no Roteiro.
 */

import { useRef } from 'react';
import { useMarqueeSelection } from '@slices/media/ui/hooks/useMarqueeSelection';
import { confirmDialog } from '@ui/core/dialog/dialog-store';
import type { LiturgyItem } from '../../contracts/liturgy-schema';

/**
 * Formata descrição detalhada para remoção de múltiplos itens do roteiro.
 *
 * @param selectedItems - Itens selecionados para exclusão.
 * @returns Texto descritivo exibido no diálogo de confirmação.
 */
function formatBatchLiturgyDeleteDescription(selectedItems: LiturgyItem[]): string {
  const preview = selectedItems
    .slice(0, 3)
    .map(item => `• ${item.type === 'BIBLE' && item.reference ? item.reference : item.title}`)
    .join('\n');
  const remaining = selectedItems.length - 3;
  const suffix = remaining > 0 ? `\n… e mais ${remaining} item(ns).` : '';
  return `Deseja remover ${selectedItems.length} itens da ordem do culto?\n\n${preview}${suffix}`;
}

/**
 * Ativa seleção por retângulo (Marquee) e exclusão em lote na aba Roteiro.
 *
 * @param items - Itens atuais da ordem do culto.
 * @param onRemoveItem - Callback opcional para remover um item por ID.
 * @returns Referência do container e controles do hook de marquee.
 */
export function useLiturgyMarquee(items: LiturgyItem[], onRemoveItem?: (itemId: string) => void) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const orderedIds = items.map(item => item.id);

  const marquee = useMarqueeSelection({
    containerRef,
    orderedIds,
    onDeleteSelected: ids => {
      if (!onRemoveItem || ids.length === 0) return;
      const targets = items.filter(item => ids.includes(item.id));
      if (targets.length === 0) return;
      const description =
        targets.length === 1 && targets[0]
          ? `Deseja remover "${targets[0].title}" da ordem do culto?`
          : formatBatchLiturgyDeleteDescription(targets);
      void confirmDialog({
        title: targets.length === 1 ? 'Remover do roteiro?' : `Remover ${targets.length} itens?`,
        description,
        confirmLabel: 'Remover',
        cancelLabel: 'Cancelar',
        destructive: true,
      }).then(confirmed => {
        if (!confirmed) return;
        for (const item of targets) onRemoveItem(item.id);
        marquee.clearSelection();
      });
    },
  });

  return { containerRef, ...marquee };
}
