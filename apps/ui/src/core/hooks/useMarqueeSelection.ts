/**
 * @module slices/media/ui/hooks/useMarqueeSelection
 * @description Hook de seleção múltipla (Marquee rubber-band, Ctrl/Meta+Clique e Shift+Clique) para grades e listas (FEAT-006).
 */

import { useEffect, useCallback, useRef } from 'react';
import type { RefObject } from 'react';
import { useSignal } from '@preact/signals-react';
import {
  buildRangeSelection,
  hasOpenOverlay,
  isEditableTarget,
  isSelectAllShortcut,
  MARQUEE_KEY_ACTIONS,
  rectsIntersect,
  shouldIgnoreMarqueeStart,
  toggleSelectionId,
} from '../utils/marquee-selection-helpers';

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
  /** Habilita o atalho `Ctrl/Cmd + A` para selecionar todos os IDs em `orderedIds`. */
  enableSelectAll?: boolean;
}

/**
 * Gerencia seleção em lote por caixa de arraste (Marquee), Ctrl/Meta+Clique, Shift+Clique e teclado.
 *
 * @param options - Opções de configuração do hook.
 * @returns Estado da seleção múltipla e manipuladores de ponteiro/clique.
 */
export function useMarqueeSelection(options: UseMarqueeSelectionOptions) {
  const { containerRef, orderedIds, onDeleteSelected, enableSelectAll = false } = options;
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

  const selectAll = useCallback(() => {
    if (orderedIds.length === 0) return;
    selectedIds.value = new Set(orderedIds);
    lastSelectedId.value = orderedIds[orderedIds.length - 1] ?? null;
  }, [orderedIds, selectedIds, lastSelectedId]);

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

      selectSingle(itemId);
      return { handledAsMultiSelect: false };
    },
    [lastSelectedId, orderedIds, selectedIds, selectSingle],
  );

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      const container = containerRef.current;
      if (!container || shouldIgnoreMarqueeStart(event, container)) return;

      dragCleanupRef.current?.();
      dragCleanupRef.current = null;

      const startClientX = event.clientX;
      const startClientY = event.clientY;
      const additive = event.ctrlKey || event.metaKey;
      const initialSelection = additive ? new Set(selectedIds.value) : new Set<string>();
      let hasStartedDragging = false;

      const cleanupListeners = () => {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
        container.removeEventListener('scroll', handleContainerScroll);
        dragCleanupRef.current = null;
      };

      const handleContainerScroll = () => {
        if (hasStartedDragging) return;
        cleanupListeners();
      };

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
        cleanupListeners();
      };

      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
      container.addEventListener('scroll', handleContainerScroll, { passive: true });
      dragCleanupRef.current = cleanupListeners;
    },
    [containerRef, selectedIds, clearSelection, isMarqueeDragging, marqueeRect],
  );

  useEffect(() => () => dragCleanupRef.current?.(), []);

  useEffect(() => {
    if (!enableSelectAll && currentSelection.size === 0) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;

      if (enableSelectAll && isSelectAllShortcut(event)) {
        if (hasOpenOverlay() || orderedIds.length === 0) return;
        event.preventDefault();
        selectAll();
        return;
      }

      if (currentSelection.size === 0) return;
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
  }, [enableSelectAll, orderedIds, currentSelection, clearSelection, selectAll, onDeleteSelected]);

  return {
    selectedIds: currentSelection,
    lastSelectedId: lastSelectedId.value,
    marqueeRect: marqueeRect.value,
    isMarqueeActive: isMarqueeDragging.value || marqueeRect.value !== null,
    clearSelection,
    selectSingle,
    selectAll,
    isSelected,
    handleItemClick,
    handlePointerDown,
  };
}
