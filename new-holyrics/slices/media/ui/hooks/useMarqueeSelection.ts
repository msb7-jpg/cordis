/**
 * @module slices/media/ui/hooks/useMarqueeSelection
 * @description Hook de seleção múltipla (Marquee rubber-band, Ctrl/Meta+Clique e Shift+Clique) para grades e listas (FEAT-006).
 */

import { useEffect, useCallback, useRef } from 'react';
import type { RefObject } from 'react';
import { useSignal } from '@preact/signals-react';

/** Coordenadas e dimensões do retângulo de seleção Marquee. */
interface MarqueeRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Opções de configuração do hook de seleção múltipla Marquee. */
interface UseMarqueeSelectionOptions {
  /** Referência ao contêiner com rolagem onde o arraste marquee pode iniciar. */
  containerRef: RefObject<HTMLElement | null>;
  /** Lista ordenada de IDs selecionáveis visíveis para suporte a Shift+Clique por intervalo. */
  orderedIds: string[];
  /** Callback acionado ao pressionar Delete/Backspace com itens selecionados. */
  onDeleteSelected?: (ids: string[]) => void;
}

type MarqueeKeyAction = 'escape' | 'delete';

const EDITABLE_TAG_NAMES = new Set(['INPUT', 'TEXTAREA']);
const MARQUEE_KEY_ACTIONS: Record<string, MarqueeKeyAction> = {
  Escape: 'escape',
  Delete: 'delete',
  Backspace: 'delete',
};

function rectsIntersect(first: DOMRect, second: { left: number; top: number; right: number; bottom: number }): boolean {
  return (
    first.left < second.right && first.right > second.left && first.top < second.bottom && first.bottom > second.top
  );
}

function buildRangeSelection(
  orderedIds: string[],
  anchorId: string,
  itemId: string,
  current: Set<string>,
  additive: boolean,
): Set<string> | null {
  const startIdx = orderedIds.indexOf(anchorId);
  const endIdx = orderedIds.indexOf(itemId);
  if (startIdx < 0 || endIdx < 0) return null;
  const rangeIds = orderedIds.slice(Math.min(startIdx, endIdx), Math.max(startIdx, endIdx) + 1);
  const next = additive ? new Set(current) : new Set<string>();
  for (const entryId of rangeIds) next.add(entryId);
  return next;
}

function toggleSelectionId(current: Set<string>, itemId: string): Set<string> {
  const next = new Set(current);
  if (next.has(itemId)) next.delete(itemId);
  else next.add(itemId);
  return next;
}

/**
 * Gerencia seleção em lote por caixa de arraste (Marquee), Ctrl/Meta+Clique, Shift+Clique e teclado.
 *
 * @param options - Opções de configuração do hook.
 * @returns Estado da seleção múltipla e manipuladores de ponteiro/clique.
 */
export function useMarqueeSelection(options: UseMarqueeSelectionOptions) {
  const { containerRef, orderedIds, onDeleteSelected } = options;
  const selectedIds = useSignal<Set<string>>(new Set());
  const lastSelectedId = useSignal<string | null>(null);
  const marqueeRect = useSignal<MarqueeRect | null>(null);
  const isMarqueeDragging = useSignal(false);
  const dragCleanupRef = useRef<(() => void) | null>(null);

  const clearSelection = useCallback(() => {
    selectedIds.value = new Set();
    lastSelectedId.value = null;
  }, [selectedIds, lastSelectedId]);

  const selectSingle = useCallback(
    (itemId: string) => {
      selectedIds.value = new Set([itemId]);
      lastSelectedId.value = itemId;
    },
    [selectedIds, lastSelectedId],
  );

  const currentSelection = selectedIds.value;
  const isSelected = useCallback((itemId: string) => currentSelection.has(itemId), [currentSelection]);

  const handleItemClick = useCallback(
    (itemId: string, event: React.MouseEvent): { handledAsMultiSelect: boolean } => {
      const hasToggleModifier = event.ctrlKey || event.metaKey;
      const anchorId = lastSelectedId.value;
      if (event.shiftKey && anchorId) {
        const rangeNext = buildRangeSelection(orderedIds, anchorId, itemId, selectedIds.value, hasToggleModifier);
        if (rangeNext) {
          selectedIds.value = rangeNext;
          return { handledAsMultiSelect: true };
        }
      }

      if (hasToggleModifier) {
        selectedIds.value = toggleSelectionId(selectedIds.value, itemId);
        lastSelectedId.value = itemId;
        return { handledAsMultiSelect: true };
      }

      if (selectedIds.value.size > 0) clearSelection();
      lastSelectedId.value = itemId;
      return { handledAsMultiSelect: false };
    },
    [lastSelectedId, orderedIds, selectedIds, clearSelection],
  );

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      const container = containerRef.current;
      if (!container) return;

      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-selectable-id], button, input, [data-no-marquee]')) return;

      dragCleanupRef.current?.();
      dragCleanupRef.current = null;

      const startClientX = event.clientX;
      const startClientY = event.clientY;
      const additive = event.ctrlKey || event.metaKey;
      const initialSelection = additive ? new Set(selectedIds.value) : new Set<string>();
      let hasStartedDragging = false;

      const handlePointerMove = (moveEvent: PointerEvent) => {
        if (
          !hasStartedDragging &&
          Math.hypot(moveEvent.clientX - startClientX, moveEvent.clientY - startClientY) <= 5
        ) {
          return;
        }
        hasStartedDragging = true;
        isMarqueeDragging.value = true;

        const containerRect = container.getBoundingClientRect();
        const viewLeft = Math.min(startClientX, moveEvent.clientX);
        const viewTop = Math.min(startClientY, moveEvent.clientY);
        const viewRight = Math.max(startClientX, moveEvent.clientX);
        const viewBottom = Math.max(startClientY, moveEvent.clientY);

        marqueeRect.value = {
          left: Math.max(0, viewLeft - containerRect.left + container.scrollLeft),
          top: Math.max(0, viewTop - containerRect.top + container.scrollTop),
          width: Math.max(0, viewRight - viewLeft),
          height: Math.max(0, viewBottom - viewTop),
        };

        const nextSelection = new Set(initialSelection);
        container.querySelectorAll<HTMLElement>('[data-selectable-id]').forEach(node => {
          const itemId = node.dataset.selectableId;
          if (!itemId) return;
          if (
            rectsIntersect(node.getBoundingClientRect(), {
              left: viewLeft,
              top: viewTop,
              right: viewRight,
              bottom: viewBottom,
            })
          ) {
            nextSelection.add(itemId);
          }
        });
        selectedIds.value = nextSelection;
      };

      const handlePointerUp = () => {
        if (!hasStartedDragging && !additive) clearSelection();
        marqueeRect.value = null;
        isMarqueeDragging.value = false;
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
        dragCleanupRef.current = null;
      };

      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
      dragCleanupRef.current = () => {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
      };
    },
    [containerRef, selectedIds, clearSelection, isMarqueeDragging, marqueeRect],
  );

  useEffect(() => () => dragCleanupRef.current?.(), []);

  useEffect(() => {
    if (currentSelection.size === 0) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if ((target?.tagName && EDITABLE_TAG_NAMES.has(target.tagName)) || target?.isContentEditable) return;

      const keyAction = MARQUEE_KEY_ACTIONS[event.key];
      if (keyAction === 'escape') {
        clearSelection();
      } else if (keyAction === 'delete' && onDeleteSelected) {
        event.preventDefault();
        onDeleteSelected(Array.from(currentSelection));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentSelection, clearSelection, onDeleteSelected]);

  return {
    selectedIds: currentSelection,
    lastSelectedId: lastSelectedId.value,
    marqueeRect: marqueeRect.value,
    isMarqueeActive: isMarqueeDragging.value || marqueeRect.value !== null,
    clearSelection,
    selectSingle,
    isSelected,
    handleItemClick,
    handlePointerDown,
  };
}
