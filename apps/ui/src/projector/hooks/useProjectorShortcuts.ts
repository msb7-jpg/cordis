/**
 * @module ui/projector/hooks/useProjectorShortcuts
 * @description Hook de ciclo de vida e atalhos declarativos (`keybindings.json`) da janela do Projetor HDMI.
 */

import { useEffect } from 'react';
import type { ActionCommand } from '@cordis/core';
import type { KeyActionId } from '@slices/keymap/contracts/keymap-contracts';
import { useKeybindings } from '@slices/keymap/ui/hooks/useKeybindings';
import { useLoadedKeybindings } from '@slices/keymap/ui/hooks/useLoadedKeybindings';

const PROJECTOR_SCOPES = ['global', 'projector'] as const;

/**
 * Configura título da janela do projetor e escuta atalhos declarativos de escopo `global` e `projector`.
 *
 * @param dispatch - Despachante opcional de comandos da FSM.
 */
export function useProjectorShortcuts(dispatch?: (command: ActionCommand) => void): void {
  const bindings = useLoadedKeybindings();

  useEffect(() => {
    document.title = 'Cordis — Projetor HDMI';
  }, []);

  const actionMap: Partial<Record<KeyActionId, () => void>> = dispatch
    ? {
        NAV_NEXT: () => dispatch({ type: 'NAV_NEXT' }),
        NAV_PREV: () => dispatch({ type: 'NAV_PREV' }),
        NAV_CLEAR: () => dispatch({ type: 'CLEAR_SCREEN' }),
        OUTPUT_BLACKOUT: () => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'blackout' }),
        OUTPUT_CLEAR_TEXT: () => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'clearText' }),
        OUTPUT_SHOW_WALLPAPER: () => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'showWallpaper' }),
        OUTPUT_FREEZE: () => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'freeze' }),
      }
    : {};

  useKeybindings({
    bindings,
    scopes: PROJECTOR_SCOPES,
    enabled: Boolean(dispatch),
    onAction: actionId => {
      actionMap[actionId]?.();
    },
  });
}
