/**
 * @module slices/navigation/ui/hooks/useTopBarMenus
 * @description Hooks de estado para menus suspensos, edição inline do título do evento e fechamento ao clicar fora.
 */

import { useEffect, useRef, type RefObject } from 'react';
import { useSignal } from '@preact/signals-react';
import type { OperatorTopBarEventOptions } from '../types/topbar-types';

const ESCAPE_KEYS = new Set(['Escape']);

/**
 * Estado e manipuladores de eventos do menu de roteiro/evento.
 */
interface TopBarEventMenuState {
  isEditingTitle: boolean;
  draftTitle: string;
  isMenuOpen: boolean;
  menuRef: RefObject<HTMLDivElement | null>;
  importInputRef: RefObject<HTMLInputElement | null>;
  setDraftTitle: (value: string) => void;
  startEditingTitle: () => void;
  cancelEditingTitle: () => void;
  commitTitle: () => void;
  toggleMenu: () => void;
  closeMenu: () => void;
}

/**
 * Hook para gerenciar o menu do evento e edição inline do título do culto.
 *
 * @param event - Opções do evento da barra superior.
 * @returns Estado, referências e callbacks do menu do evento.
 */
export function useTopBarEventMenu(event: OperatorTopBarEventOptions): TopBarEventMenuState {
  const eventTitle = event.eventTitle ?? 'Culto de Celebração';
  const onChangeEventTitle = event.onChangeEventTitle;
  const isEditingTitle = useSignal(false);
  const draftTitle = useSignal(eventTitle);
  const isMenuOpen = useSignal(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    draftTitle.value = eventTitle;
  }, [eventTitle, draftTitle]);

  useEffect(() => {
    const handleClickOutside = (mouseEvent: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(mouseEvent.target as Node)) {
        isMenuOpen.value = false;
      }
    };
    const handleKeyDown = (keyEvent: KeyboardEvent) => {
      if (ESCAPE_KEYS.has(keyEvent.key) && isMenuOpen.value) {
        isMenuOpen.value = false;
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  const commitTitle = () => {
    isEditingTitle.value = false;
    const trimmed = draftTitle.value.trim();
    if (trimmed && trimmed !== eventTitle) {
      onChangeEventTitle?.(trimmed);
    } else {
      draftTitle.value = eventTitle;
    }
  };

  return {
    isEditingTitle: isEditingTitle.value,
    draftTitle: draftTitle.value,
    isMenuOpen: isMenuOpen.value,
    menuRef,
    importInputRef,
    setDraftTitle: (value: string) => {
      draftTitle.value = value;
    },
    startEditingTitle: () => {
      isMenuOpen.value = false;
      isEditingTitle.value = true;
    },
    cancelEditingTitle: () => {
      draftTitle.value = eventTitle;
      isEditingTitle.value = false;
    },
    commitTitle,
    toggleMenu: () => {
      isMenuOpen.value = !isMenuOpen.value;
    },
    closeMenu: () => {
      isMenuOpen.value = false;
    },
  };
}

/**
 * Estado e manipuladores de eventos do menu de ferramentas.
 */
interface TopBarToolsMenuState {
  isOpen: boolean;
  menuRef: RefObject<HTMLDivElement | null>;
  toggleMenu: () => void;
  closeMenu: () => void;
}

/**
 * Hook para gerenciar o menu suspenso de ferramentas do operador.
 *
 * @returns Estado, referências e callbacks do menu de ferramentas.
 */
export function useTopBarToolsMenu(): TopBarToolsMenuState {
  const isOpen = useSignal(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (mouseEvent: MouseEvent) => {
      const target = mouseEvent.target as Node;
      // Permite clicar nos botões do tour (Avançar/Anterior/Progresso) sem fechar o menu Ferramentas
      if (target instanceof Element && target.closest('[data-testid="tour-dialog"]')) {
        return;
      }
      if (menuRef.current && !menuRef.current.contains(target)) {
        isOpen.value = false;
      }
    };
    const handleKeyDown = (keyEvent: KeyboardEvent) => {
      if (ESCAPE_KEYS.has(keyEvent.key) && isOpen.value) {
        isOpen.value = false;
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return {
    isOpen: isOpen.value,
    menuRef,
    toggleMenu: () => {
      isOpen.value = !isOpen.value;
    },
    closeMenu: () => {
      isOpen.value = false;
    },
  };
}
