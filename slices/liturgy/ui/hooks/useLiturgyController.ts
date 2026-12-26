/**
 * @module slices/liturgy/ui/hooks/useLiturgyController
 * @description Headless Controller para a gestão do roteiro e mídias na Coluna 1 (Esquerda) do operador.
 */

import { useSignal } from '@preact/signals-react';
import { confirmDialog } from '@ui/core/dialog/dialog-store';
import {
  useCurrentLiturgyQuery,
  useReorderLiturgyMutation,
  useAddLiturgyItemMutation,
  useSaveLiturgyMutation,
  useRemoveLiturgyItemMutation,
  useUpdateLiturgyTitleMutation,
} from '../queries/liturgy-queries';
import type { LiturgyItem } from '../../contracts/liturgy-schema';
import { parseDroppedBatch, parseDroppedCordisItem } from '../utils/liturgy-drop-parser';
import { confirmAddLiturgyBatch, confirmAddLiturgyItem } from '../utils/liturgy-duplicate-guard';

type LiturgyTextItem = Extract<LiturgyItem, { type: 'TEXT' }>;

interface ContextMenuState {
  isOpen: boolean;
  posX: number;
  posY: number;
  item?: LiturgyItem | null;
}

function parseSourceDragIndex(draggedValue: number | null, dataTransfer: DataTransfer): number | null {
  if (draggedValue !== null) return draggedValue;
  const raw = dataTransfer.getData('text/plain');
  if (!raw) return null;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

/**
 * Hook orquestrador do roteiro litúrgico na UI com Drag & Drop universal, dedup e menu de contexto.
 *
 * @returns Estados e manipuladores de Drag & Drop, menu de contexto, notas e adições.
 */
export function useLiturgyController() {
  const { data: liturgy, isLoading } = useCurrentLiturgyQuery();
  const { mutate: reorderLiturgy } = useReorderLiturgyMutation();
  const { mutate: addItem } = useAddLiturgyItemMutation();
  const { mutate: saveLiturgy } = useSaveLiturgyMutation();
  const { mutate: removeItem } = useRemoveLiturgyItemMutation();
  const { mutate: updateTitle } = useUpdateLiturgyTitleMutation();

  const draggedIndex = useSignal<number | null>(null);
  const dropTargetIndex = useSignal<number | null>(null);
  const contextMenu = useSignal<ContextMenuState>({ isOpen: false, posX: 0, posY: 0, item: null });
  const isQuickTextOpen = useSignal(false);
  const isNoteModalOpen = useSignal(false);
  const editingNoteItem = useSignal<LiturgyTextItem | null>(null);

  const handleDragStart = (event: React.DragEvent, index: number) => {
    draggedIndex.value = index;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(index));
  };

  const handleDragOver = (event: React.DragEvent, index?: number) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    dropTargetIndex.value = typeof index === 'number' ? index : (liturgy?.items.length ?? 0);
  };

  const handleDragEnd = () => {
    draggedIndex.value = null;
    dropTargetIndex.value = null;
  };

  const insertBatchItems = (newItems: LiturgyItem[], dropIndex?: number) => {
    if (liturgy) {
      const nextItems = [...liturgy.items];
      const targetIndex =
        typeof dropIndex === 'number' && dropIndex >= 0 && dropIndex <= nextItems.length ? dropIndex : nextItems.length;
      nextItems.splice(targetIndex, 0, ...newItems);
      saveLiturgy({ ...liturgy, items: nextItems });
      return;
    }
    for (const [offset, droppedItem] of newItems.entries()) {
      addItem({ item: droppedItem, insertIndex: typeof dropIndex === 'number' ? dropIndex + offset : undefined });
    }
  };

  const tryHandleExternalDrop = (dataTransfer: DataTransfer, dropIndex?: number): boolean => {
    const currentItems = liturgy?.items ?? [];
    const batchPayload = dataTransfer.getData('application/cordis-items');
    const batchItems = batchPayload ? parseDroppedBatch(batchPayload) : [];
    if (batchItems.length > 0) {
      void confirmAddLiturgyBatch(currentItems, batchItems).then(allowed => {
        if (allowed) insertBatchItems(batchItems, dropIndex);
      });
      return true;
    }
    const customPayload = dataTransfer.getData('application/cordis-item');
    if (!customPayload) return false;
    const newItem = parseDroppedCordisItem(customPayload);
    if (newItem) {
      void confirmAddLiturgyItem(currentItems, newItem).then(allowed => {
        if (allowed) addItem({ item: newItem, insertIndex: dropIndex });
      });
    }
    return true;
  };

  const reorderDroppedItem = (sourceIndex: number | null, dropIndex?: number) => {
    if (sourceIndex === null || !liturgy || liturgy.items.length === 0) return;
    const targetIndex = typeof dropIndex === 'number' ? dropIndex : liturgy.items.length - 1;
    if (sourceIndex === targetIndex || sourceIndex >= liturgy.items.length) return;
    const items = [...liturgy.items];
    const [moved] = items.splice(sourceIndex, 1);
    if (!moved) return;
    items.splice(targetIndex, 0, moved);
    reorderLiturgy(items.map(item => item.id));
  };

  const handleDrop = (event: React.DragEvent, dropIndex?: number) => {
    event.preventDefault();
    if (!tryHandleExternalDrop(event.dataTransfer, dropIndex)) {
      const sourceIndex = parseSourceDragIndex(draggedIndex.value, event.dataTransfer);
      reorderDroppedItem(sourceIndex, dropIndex);
    }
    handleDragEnd();
  };

  const handleOpenContextMenu = (event: React.MouseEvent, item?: LiturgyItem | null) => {
    event.preventDefault();
    event.stopPropagation();
    contextMenu.value = { isOpen: true, posX: event.clientX, posY: event.clientY, item: item || null };
  };

  const handleAddCountdown = () => {
    addItem({
      item: {
        id: `item-countdown-${Date.now()}`,
        type: 'COUNTDOWN',
        title: 'Contagem Regressiva (5 min)',
        targetDurationSeconds: 300,
        description: 'Início do culto',
      },
    });
  };

  const handleSaveNoteItem = (noteItem: LiturgyTextItem) => {
    if (liturgy && liturgy.items.some(existing => existing.id === noteItem.id)) {
      const nextItems = liturgy.items.map(existing => (existing.id === noteItem.id ? noteItem : existing));
      saveLiturgy({ ...liturgy, items: nextItems });
      return;
    }
    addItem({ item: noteItem });
  };

  const handleMoveItemRelative = (target: LiturgyItem, delta: -1 | 1) => {
    if (!liturgy) return;
    const items = [...liturgy.items];
    const currentIndex = items.findIndex(entry => entry.id === target.id);
    const nextIndex = currentIndex + delta;
    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= items.length) return;
    const [moved] = items.splice(currentIndex, 1);
    if (!moved) return;
    items.splice(nextIndex, 0, moved);
    reorderLiturgy(items.map(entry => entry.id));
  };

  const handleAddCustomItem = (item: LiturgyItem, insertIndex?: number) => {
    void confirmAddLiturgyItem(liturgy?.items ?? [], item).then(allowed => {
      if (allowed) addItem({ item, insertIndex });
    });
  };

  return {
    liturgy,
    isLoading,
    draggedIndex: draggedIndex.value,
    dropTargetIndex: dropTargetIndex.value,
    contextMenu: contextMenu.value,
    isQuickTextOpen: isQuickTextOpen.value,
    setIsQuickTextOpen: (open: boolean) => {
      isQuickTextOpen.value = open;
    },
    isNoteModalOpen: isNoteModalOpen.value,
    editingNoteItem: editingNoteItem.value,
    closeNoteModal: () => {
      isNoteModalOpen.value = false;
      editingNoteItem.value = null;
    },
    handleDragStart,
    handleDragOver,
    handleDragEnd,
    handleDrop,
    handleOpenContextMenu,
    handleCloseContextMenu: () => {
      contextMenu.value = { ...contextMenu.value, isOpen: false };
    },
    handleAddCountdown,
    handleAddNote: () => {
      editingNoteItem.value = null;
      isNoteModalOpen.value = true;
    },
    handleEditNote: (item: LiturgyTextItem) => {
      editingNoteItem.value = item;
      isNoteModalOpen.value = true;
    },
    handleSaveNoteItem,
    handleDuplicateItem: (target: LiturgyItem) =>
      addItem({ item: { ...target, id: `${target.id}-copy-${Date.now()}`, title: `${target.title} (Cópia)` } }),
    handleMoveItemUp: (target: LiturgyItem) => handleMoveItemRelative(target, -1),
    handleMoveItemDown: (target: LiturgyItem) => handleMoveItemRelative(target, 1),
    handleReorderItems: (orderedIds: string[]) => reorderLiturgy(orderedIds),
    handleAddCustomItem,
    handleRemoveItem: async (id: string) => {
      const confirmed = await confirmDialog({
        title: 'Remover Item do Roteiro',
        description: 'Deseja remover este item do roteiro?',
        confirmLabel: 'Remover',
        destructive: true,
      });
      if (!confirmed) return;
      removeItem(id);
    },
    handleUpdateTitle: (title: string) => updateTitle(title),
  };
}
