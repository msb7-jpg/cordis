/**
 * @module ui/projector/hooks/useProjectorShortcuts
 * @description Hook de ciclo de vida e atalhos de emergência (F1/F2) da janela do Projetor HDMI.
 */

import { useEffect } from 'react';
import type { ActionCommand } from '@cordis/core';

const PROJECTOR_SHORTCUT_KEY = {
  F1: 'F1',
  F2: 'F2',
  F3: 'F3',
} as const;

/**
 * Configura título da janela do projetor e escuta atalhos de emergência F1 (Blackout) e F2 (Ocultar Letra).
 *
 * @param dispatch - Despachante opcional de comandos da FSM.
 */
export function useProjectorShortcuts(dispatch?: (command: ActionCommand) => void): void {
  useEffect(() => {
    document.title = 'Cordis — Projetor HDMI';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === PROJECTOR_SHORTCUT_KEY.F1 && dispatch) {
        event.preventDefault();
        dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'blackout' });
      } else if (event.key === PROJECTOR_SHORTCUT_KEY.F2 && dispatch) {
        event.preventDefault();
        dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'clearText' });
      } else if (event.key === PROJECTOR_SHORTCUT_KEY.F3 && dispatch) {
        event.preventDefault();
        dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'showWallpaper' });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [dispatch]);
}
