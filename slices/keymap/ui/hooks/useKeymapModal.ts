/**
 * @module slices/keymap/ui/hooks/useKeymapModal
 * @description Headless controller somente leitura para o modal de consulta de atalhos de teclado.
 */

import { useEffect } from 'react';
import { useComputed, useSignal } from '@preact/signals-react';
import type { Keybinding } from '../../contracts/keymap-contracts';
import { DEFAULT_KEYMAP_CONFIG } from '../../contracts/keymap-contracts';
import { keymapService } from '../services/keymap-service';

const ESCAPE_KEY = 'Escape' as const;

/**
 * Filtra uma lista de atalhos pela descrição, combinação de teclas ou identificador da ação.
 *
 * @param bindings - Lista de atalhos registrados.
 * @param query - Termo pesquisado pelo operador.
 * @returns Atalhos correspondentes ao filtro.
 */
export function filterKeybindings(bindings: Keybinding[], query: string): Keybinding[] {
  const normalized = query.toLowerCase().trim();
  if (!normalized) return bindings;

  return bindings.filter(
    item =>
      item.description.toLowerCase().includes(normalized) ||
      item.combo.toLowerCase().includes(normalized) ||
      item.action.toLowerCase().includes(normalized),
  );
}

/**
 * Gerencia carregamento, filtro e atalho Escape para `KeymapModal`.
 *
 * @param isOpen - Indica se o modal está aberto.
 * @param onClose - Callback para fechar o modal.
 * @returns Estado reativo e manipuladores de busca do modal de atalhos.
 */
export function useKeymapModal(isOpen: boolean, onClose: () => void) {
  const bindings = useSignal<Keybinding[]>(DEFAULT_KEYMAP_CONFIG.bindings);
  const searchQuery = useSignal('');

  const isApple = useComputed(() => {
    if (typeof navigator === 'undefined') return false;
    return /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent);
  });

  useEffect(() => {
    if (!isOpen) return;

    keymapService
      .getKeymap()
      .then(config => {
        if (config?.bindings) {
          bindings.value = config.bindings;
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

  const filteredBindings = useComputed(() => filterKeybindings(bindings.value, searchQuery.value));

  return {
    searchQuery: searchQuery.value,
    setSearchQuery: (value: string) => {
      searchQuery.value = value;
    },
    isApple: isApple.value,
    filteredBindings: filteredBindings.value,
  };
}
