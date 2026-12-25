/**
 * @module slices/keymap/ui/hooks/useOperatorShortcuts
 * @description Hook de atalhos do operador construído sobre o motor declarativo `useKeybindings`.
 *
 * ## Responsabilidades:
 * - Mapear os callbacks do operador para as ações declarativas canônicas (`KeyActionId`).
 * - Fornecer compatibilidade transparente para o console do operador e modais.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import { useKeybindings } from './useKeybindings';
import type { KeyActionId, Keybinding } from '../../contracts/keymap-contracts';
import { DEFAULT_KEYBINDINGS } from '../../contracts/keymap-contracts';
import { keymapService } from '../services/keymap-service';

const BIBLE_SHORTCUT_KEY = 'b' as const;
const EDITABLE_TAGS: ReadonlySet<string> = new Set(['INPUT', 'TEXTAREA']);

function isBibleShortcutEvent(event: KeyboardEvent): boolean {
  if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return false;
  if (event.key.toLowerCase() !== BIBLE_SHORTCUT_KEY) return false;
  const target = event.target as HTMLElement | null;
  if (!target) return true;
  return !EDITABLE_TAGS.has(target.tagName) && !target.isContentEditable;
}

/**
 * Callbacks e estado modal para conectar atalhos declarativos ao console do operador.
 */
interface OperatorShortcutsOptions {
  isSpotlightOpen: boolean;
  isModalOpen?: boolean;
  onToggleSpotlight: () => void;
  onOpenBible?: () => void;
  onNavNext: () => void;
  onNavPrev: () => void;
  onOutputBlackout?: () => void;
  onOutputClearText?: () => void;
  onOutputClearBg?: () => void;
  onOutputFreeze?: () => void;
  onOpenAutomation?: () => void;
  onOpenKeymap?: () => void;
  onClearScreen?: () => void;
}

/**
 * Escuta eventos de teclado no window conectando o motor declarativo aos manipuladores do console.
 *
 * @param options - Ações e estados para os atalhos do operador.
 */
export function useOperatorShortcuts(options: OperatorShortcutsOptions): void {
  const {
    isSpotlightOpen,
    isModalOpen = false,
    onToggleSpotlight,
    onOpenBible,
    onNavNext,
    onNavPrev,
    onOutputBlackout,
    onOutputClearText,
    onOutputClearBg,
    onOutputFreeze,
    onOpenAutomation,
    onOpenKeymap,
    onClearScreen,
  } = options;
  const bindings = useSignal<Keybinding[]>(DEFAULT_KEYBINDINGS);

  useEffect(() => {
    let isActive = true;

    const loadKeymap = () => {
      keymapService
        .getKeymap()
        .then(config => {
          if (isActive && Array.isArray(config?.bindings) && config.bindings.length > 0) {
            bindings.value = config.bindings;
          }
        })
        .catch(() => {
          // Mantém DEFAULT_KEYBINDINGS em caso de falha de rede
        });
    };

    loadKeymap();
    window.addEventListener('cordis:keymap-updated', loadKeymap);
    return () => {
      isActive = false;
      window.removeEventListener('cordis:keymap-updated', loadKeymap);
    };
  }, [bindings]);

  const actionMap: Partial<Record<KeyActionId, () => void>> = {
    NAV_NEXT: onNavNext,
    NAV_PREV: onNavPrev,
    OUTPUT_BLACKOUT: onOutputBlackout,
    OUTPUT_CLEAR_TEXT: onOutputClearText,
    OUTPUT_CLEAR_BG: onOutputClearBg,
    OUTPUT_FREEZE: onOutputFreeze,
    OPEN_SPOTLIGHT: onToggleSpotlight,
    NAV_CLEAR: () => {
      if (isSpotlightOpen) {
        onToggleSpotlight();
        return;
      }
      if (!isModalOpen) {
        onClearScreen?.();
      }
    },
    OPEN_AUTOMATION: onOpenAutomation,
    OPEN_KEYMAP: onOpenKeymap,
  };

  useEffect(() => {
    if (!onOpenBible) return;
    const handleBibleKey = (event: KeyboardEvent) => {
      if (!isBibleShortcutEvent(event)) return;
      event.preventDefault();
      onOpenBible();
    };
    window.addEventListener('keydown', handleBibleKey);
    return () => window.removeEventListener('keydown', handleBibleKey);
  }, [onOpenBible]);

  useKeybindings({
    bindings: bindings.value,
    enabled: true,
    isModalOpen: isSpotlightOpen || isModalOpen,
    onAction: actionId => {
      actionMap[actionId]?.();
    },
  });
}
