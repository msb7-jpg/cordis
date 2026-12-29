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
  Escape: 'Escape',
} as const;

/**
 * Configura título da janela do projetor e escuta atalhos de emergência F1 (Blackout), F2 (Ocultar Letra),
 * F3 (Papel de Parede) e Escape (Limpar projeção mantendo a janela aberta no papel de parede).
 *
 * @param dispatch - Despachante opcional de comandos da FSM.
 */
export function useProjectorShortcuts(dispatch?: (command: ActionCommand) => void): void {
  useEffect(() => {
    document.title = 'Cordis — Projetor HDMI';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!dispatch) return;
      if (event.key === PROJECTOR_SHORTCUT_KEY.F1) {
        event.preventDefault();
        dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'blackout' });
      } else if (event.key === PROJECTOR_SHORTCUT_KEY.F2) {
        event.preventDefault();
        dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'clearText' });
      } else if (event.key === PROJECTOR_SHORTCUT_KEY.F3) {
        event.preventDefault();
        dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'showWallpaper' });
      } else if (event.key === PROJECTOR_SHORTCUT_KEY.Escape) {
        event.preventDefault();
        dispatch({ type: 'CLEAR_SCREEN' });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [dispatch]);
}
