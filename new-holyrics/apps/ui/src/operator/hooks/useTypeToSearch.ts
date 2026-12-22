/**
 * @module ui/operator/hooks/useTypeToSearch
 * @description Ativa busca ao começar a digitar fora de campos editáveis e modais (onStartTyping).
 */

import { useEffect } from 'react';
import { dialogStore } from '@ui/core/dialog/dialog-store';

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);
const IGNORED_SINGLE_KEYS = new Set([' ']);

function hasBlockedModifier(event: KeyboardEvent): boolean {
  return event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey;
}

function isEditableTarget(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  if (!element) return false;
  return EDITABLE_TAGS.has(element.tagName) || element.isContentEditable;
}

/**
 * Determina se um evento de teclado deve iniciar busca automática (onStartTyping).
 *
 * @param event - Evento `keydown` capturado na janela.
 * @returns `true` quando é uma tecla imprimível segura fora de campos editáveis.
 */
function shouldStartTypingSearch(event: KeyboardEvent): boolean {
  if (dialogStore.isOpen() || hasBlockedModifier(event)) return false;
  if (event.key.length !== 1 || IGNORED_SINGLE_KEYS.has(event.key)) return false;
  return !isEditableTarget(event.target);
}

/**
 * Escuta digitação livre no console do operador e abre a busca rápida (`Spotlight`) ou foca o campo de pesquisa.
 *
 * @param enabled - Desabilitado quando qualquer modal ou diálogo já está aberto.
 * @param onTriggerSearch - Callback chamado com o primeiro caractere digitado.
 */
export function useTypeToSearch(enabled: boolean, onTriggerSearch: (initialChar: string) => void): void {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!shouldStartTypingSearch(event)) return;
      onTriggerSearch(event.key);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, onTriggerSearch]);
}
