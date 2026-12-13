/**
 * @module slices/keymap/ui/hooks/useKeymapModal
 * @description Headless controller para o modal de consulta e restauração de atalhos de teclado.
 */

import { useEffect } from 'react';
import { useComputed, useSignal } from '@preact/signals-react';
import type { Keybinding, KeymapConfig } from '../../contracts/keymap-contracts';
import { DEFAULT_KEYMAP_CONFIG } from '../../contracts/keymap-contracts';

const ESCAPE_KEY = 'Escape' as const;

/**
 * Gerencia carregamento, filtro, atalho Escape e restauração de fábrica para `KeymapModal`.
 *
 * @param isOpen - Indica se o modal está aberto.
 * @param onClose - Callback para fechar o modal.
 * @returns Estado reativo e manipuladores do modal de atalhos.
 */
export function useKeymapModal(isOpen: boolean, onClose: () => void) {
  const bindings = useSignal<Keybinding[]>(DEFAULT_KEYMAP_CONFIG.bindings);
  const searchQuery = useSignal('');
  const resetFeedback = useSignal(false);

  const isApple = useComputed(() => {
    if (typeof navigator === 'undefined') return false;
    return /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent);
  });

  useEffect(() => {
    if (!isOpen) return;

    fetch('/api/keymap')
      .then(res => res.json())
      .then((json: { ok: boolean; data?: KeymapConfig }) => {
        if (json.ok && json.data?.bindings) {
          bindings.value = json.data.bindings;
        }
      })
      .catch(() => {
        // Fallback para os padrões caso o daemon esteja inacessível
      });
  }, [isOpen, bindings]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === ESCAPE_KEY) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const filteredBindings = useComputed(() => {
    const query = searchQuery.value.toLowerCase().trim();
    if (!query) return bindings.value;

    return bindings.value.filter(
      item =>
        item.description.toLowerCase().includes(query) ||
        item.combo.toLowerCase().includes(query) ||
        item.action.toLowerCase().includes(query),
    );
  });

  const handleReset = async () => {
    try {
      const res = await fetch('/api/keymap/reset', { method: 'POST' });
      const json = (await res.json()) as { ok: boolean; data?: KeymapConfig };
      if (json.ok && json.data?.bindings) {
        bindings.value = json.data.bindings;
        resetFeedback.value = true;
        setTimeout(() => {
          resetFeedback.value = false;
        }, 2500);
      }
    } catch {
      // Ignora erro de reset
    }
  };

  return {
    searchQuery: searchQuery.value,
    setSearchQuery: (value: string) => {
      searchQuery.value = value;
    },
    resetFeedback: resetFeedback.value,
    isApple: isApple.value,
    filteredBindings: filteredBindings.value,
    handleReset,
  };
}
