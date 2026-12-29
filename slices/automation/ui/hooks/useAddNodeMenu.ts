/**
 * @module slices/automation/ui/hooks/useAddNodeMenu
 * @description Estado de abertura, busca e fechamento por clique externo/Escape do menu `+ Adicionar Nó`.
 */

import { useEffect, useRef } from 'react';
import { useSignal } from '@preact/signals-react';
import type { AutomationNode } from '../../contracts/automation-contracts';

const ESCAPE_KEY = 'Escape' as const;

/**
 * Gerencia abertura, busca e fechamento acessível do popover categorizado de criação de nós.
 *
 * @param onAddNode - Callback disparado com o tipo de nó selecionado.
 * @returns Estado reativo, referência de container e ações do menu.
 */
export function useAddNodeMenu(onAddNode: (kind: AutomationNode['kind']) => void) {
  const isOpen = useSignal(false);
  const searchQuery = useSignal('');
  const menuRef = useRef<HTMLDivElement>(null);

  const closeMenu = () => {
    isOpen.value = false;
    searchQuery.value = '';
  };

  const toggleMenu = () => {
    if (isOpen.value) {
      closeMenu();
      return;
    }
    isOpen.value = true;
  };

  const selectNode = (kind: AutomationNode['kind']) => {
    onAddNode(kind);
    closeMenu();
  };

  useEffect(() => {
    if (!isOpen.value) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (target && menuRef.current && !menuRef.current.contains(target)) {
        isOpen.value = false;
        searchQuery.value = '';
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === ESCAPE_KEY) {
        isOpen.value = false;
        searchQuery.value = '';
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('contextmenu', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('contextmenu', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen.value, isOpen, searchQuery]);

  return {
    isOpen: isOpen.value,
    searchQuery: searchQuery.value,
    menuRef,
    toggleMenu,
    closeMenu,
    setSearchQuery: (value: string) => {
      searchQuery.value = value;
    },
    selectNode,
  };
}
