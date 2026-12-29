/**
 * @module slices/keymap/ui/hooks/useOperatorShortcuts
 * @description Hook de atalhos do operador construído sobre o motor declarativo `useKeybindings`.
 *
 * ## Responsabilidades:
 * - Mapear os callbacks do operador para as ações declarativas canônicas (`KeyActionId`).
 * - Carregar os atalhos declarativos de `keybindings.json` via `useLoadedKeybindings`.
 */

import { useKeybindings } from './useKeybindings';
import { useLoadedKeybindings } from './useLoadedKeybindings';
import type { KeyActionId } from '../../contracts/keymap-contracts';

const OPERATOR_SCOPES = ['global', 'operator'] as const;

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
  onOutputWallpaper?: () => void;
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
    onOutputWallpaper,
    onOutputFreeze,
    onOpenAutomation,
    onOpenKeymap,
    onClearScreen,
  } = options;
  const bindings = useLoadedKeybindings();

  const actionMap: Partial<Record<KeyActionId, () => void>> = {
    NAV_NEXT: onNavNext,
    NAV_PREV: onNavPrev,
    OUTPUT_BLACKOUT: onOutputBlackout,
    OUTPUT_CLEAR_TEXT: onOutputClearText,
    OUTPUT_SHOW_WALLPAPER: onOutputWallpaper,
    OUTPUT_FREEZE: onOutputFreeze,
    OPEN_SPOTLIGHT: onToggleSpotlight,
    OPEN_BIBLE: onOpenBible,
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

  useKeybindings({
    bindings,
    scopes: OPERATOR_SCOPES,
    enabled: true,
    isModalOpen: isSpotlightOpen || isModalOpen,
    onAction: actionId => {
      actionMap[actionId]?.();
    },
  });
}
