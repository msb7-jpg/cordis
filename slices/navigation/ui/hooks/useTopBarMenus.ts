/**
 * @module slices/navigation/ui/hooks/useTopBarMenus
 * @description Hook de estado para menus suspensos, edição inline do título do evento e fechamento ao clicar fora.
 */

import { useEffect, useRef, type RefObject } from 'react';
import { useSignal } from '@preact/signals-react';

/**
 * Estado e referências dos menus da barra superior do operador.
 */
interface TopBarMenusState {
  isEditingTitle: boolean;
  draftTitle: string;
  isEventMenuOpen: boolean;
  isToolsMenuOpen: boolean;
  eventMenuRef: RefObject<HTMLDivElement | null>;
  toolsMenuRef: RefObject<HTMLDivElement | null>;
  importInputRef: RefObject<HTMLInputElement | null>;
  setDraftTitle: (value: string) => void;
  startEditingTitle: () => void;
  cancelEditingTitle: () => void;
  commitTitle: () => void;
  toggleEventMenu: () => void;
  closeEventMenu: () => void;
  toggleToolsMenu: () => void;
  closeToolsMenu: () => void;
}

/**
 * Controla a abertura dos menus da barra superior e a edição inline do título do culto.
 *
 * @param eventTitle - Título atual do roteiro do culto.
 * @param onChangeEventTitle - Callback opcional invocado ao confirmar novo título.
 * @returns Estado, referências de DOM e handlers dos menus da barra superior.
 */
export function useTopBarMenus(eventTitle: string, onChangeEventTitle?: (nextTitle: string) => void): TopBarMenusState {
  const isEditingTitle = useSignal(false);
  const draftTitle = useSignal(eventTitle);
  const isEventMenuOpen = useSignal(false);
  const isToolsMenuOpen = useSignal(false);
  const eventMenuRef = useRef<HTMLDivElement | null>(null);
  const toolsMenuRef = useRef<HTMLDivElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    draftTitle.value = eventTitle;
  }, [eventTitle, draftTitle]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (eventMenuRef.current && !eventMenuRef.current.contains(event.target as Node)) {
        isEventMenuOpen.value = false;
      }
      if (toolsMenuRef.current && !toolsMenuRef.current.contains(event.target as Node)) {
        isToolsMenuOpen.value = false;
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isEventMenuOpen, isToolsMenuOpen]);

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
    isEventMenuOpen: isEventMenuOpen.value,
    isToolsMenuOpen: isToolsMenuOpen.value,
    eventMenuRef,
    toolsMenuRef,
    importInputRef,
    setDraftTitle: (value: string) => {
      draftTitle.value = value;
    },
    startEditingTitle: () => {
      isEventMenuOpen.value = false;
      isEditingTitle.value = true;
    },
    cancelEditingTitle: () => {
      draftTitle.value = eventTitle;
      isEditingTitle.value = false;
    },
    commitTitle,
    toggleEventMenu: () => {
      isEventMenuOpen.value = !isEventMenuOpen.value;
    },
    closeEventMenu: () => {
      isEventMenuOpen.value = false;
    },
    toggleToolsMenu: () => {
      isToolsMenuOpen.value = !isToolsMenuOpen.value;
    },
    closeToolsMenu: () => {
      isToolsMenuOpen.value = false;
    },
  };
}
