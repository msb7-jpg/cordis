/**
 * @module slices/liturgy/ui/hooks/useLiturgyDeleteShortcut
 * @description Atalho `Delete` na aba Roteiro com modal de confirmação antes de remover o item selecionado.
 */

import { useEffect } from 'react';
import { confirmDialog } from '@ui/core/dialog/dialog-store';
import type { LiturgyItem } from '../../contracts/liturgy-schema';

const DELETE_KEY = 'Delete' as const;
const EDITABLE_TAGS: ReadonlySet<string> = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

interface UseLiturgyDeleteShortcutOptions {
  enabled: boolean;
  selectedItemId?: string | null;
  items: LiturgyItem[];
  onRemoveItem: (itemId: string) => void;
}

function isEditableOrDialogTarget(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  if (!element) return false;
  return EDITABLE_TAGS.has(element.tagName) || element.isContentEditable || Boolean(element.closest('[role="dialog"]'));
}

/**
 * Permite remover o item selecionado do roteiro pressionando `Delete` após confirmação em modal.
 *
 * @param options - Estado da aba ativa, item selecionado, lista e callback de remoção.
 */
export function useLiturgyDeleteShortcut(options: UseLiturgyDeleteShortcutOptions): void {
  const { enabled, selectedItemId, items, onRemoveItem } = options;

  useEffect(() => {
    if (!enabled || !selectedItemId) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== DELETE_KEY || isEditableOrDialogTarget(event.target)) return;
      const targetItem = items.find(entry => entry.id === selectedItemId);
      if (!targetItem) return;

      event.preventDefault();
      void confirmDialog({
        title: 'Remover do roteiro?',
        description: `Deseja remover "${targetItem.title}" da ordem do culto?`,
        confirmLabel: 'Remover',
        cancelLabel: 'Cancelar',
        destructive: true,
      }).then(confirmed => {
        if (confirmed) onRemoveItem(targetItem.id);
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, selectedItemId, items, onRemoveItem]);
}
