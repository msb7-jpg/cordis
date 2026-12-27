/**
 * @module slices/keymap/ui/hooks/useKeybindings
 * @description Hook reativo que escuta e despacha atalhos de teclado configurados em `keybindings.json`.
 *
 * ## Responsabilidades:
 * - Escutar eventos de teclado globais no navegador respeitando o foco de campos de texto e modais.
 * - Localizar o atalho correspondente via `matchesKeyCombo`.
 * - Prevenir o comportamento padrão do navegador (`event.preventDefault()`) para atalhos capturados.
 * - Invocar os manipuladores de ação informados.
 */

import { useEffect } from 'react';
import type { KeyActionId, Keybinding } from '../../contracts/keymap-contracts';
import { matchesKeyCombo, DEFAULT_KEYBINDINGS } from '../../contracts/keymap-contracts';

const EDITABLE_TAG_NAMES: ReadonlySet<string> = new Set(['INPUT', 'TEXTAREA']);

/**
 * Opções de configuração para a escuta declarativa de atalhos de teclado.
 */
interface UseKeybindingsOptions {
  bindings?: Keybinding[];
  enabled?: boolean;
  isModalOpen?: boolean;
  onAction: (actionId: KeyActionId) => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  if (!element) return false;
  return EDITABLE_TAG_NAMES.has(element.tagName) || Boolean(element.isContentEditable);
}

function shouldSkipBinding(action: KeyActionId, isInputFocused: boolean, isModalOpen: boolean): boolean {
  if (isInputFocused && action !== 'NAV_CLEAR') return true;
  if (isModalOpen && (action === 'NAV_NEXT' || action === 'NAV_PREV')) return true;
  return false;
}

function hasOpenDialog(): boolean {
  return typeof document !== 'undefined' && Boolean(document.querySelector('[role="dialog"]'));
}

/**
 * Escuta atalhos de teclado no window de forma declarativa e determinística.
 *
 * @param options - Opções de configuração e callback de ação.
 */
export function useKeybindings(options: UseKeybindingsOptions): void {
  const { bindings = DEFAULT_KEYBINDINGS, enabled = true, isModalOpen = false, onAction } = options;
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const isInputFocused = isEditableTarget(event.target);
      const isDialogActive = isModalOpen || hasOpenDialog();
      const matched = bindings.find(
        binding =>
          matchesKeyCombo(event, binding.combo) && !shouldSkipBinding(binding.action, isInputFocused, isDialogActive),
      );
      if (!matched) return;

      event.preventDefault();
      event.stopPropagation();
      onAction(matched.action);
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [bindings, enabled, isModalOpen, onAction]);
}
