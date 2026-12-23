/**
 * @module ui/projector/hooks/useProjectorFullscreen
 * @description Controla entrada e saída em tela cheia na janela do projetor via navegador.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import { isTauriRuntime } from '@slices/navigation/ui/hooks/monitor-detection';

/**
 * Monitora o estado de tela cheia do navegador e expõe alternância por duplo clique.
 *
 * @returns Estado `showHint` e função `toggleFullscreen`.
 */
export function useProjectorFullscreen() {
  const isFullscreen = useSignal(typeof document !== 'undefined' && Boolean(document.fullscreenElement));
  const isTauri = isTauriRuntime();

  useEffect(() => {
    if (isTauri || typeof document === 'undefined') return;
    const syncState = () => {
      isFullscreen.value = Boolean(document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', syncState);
    return () => document.removeEventListener('fullscreenchange', syncState);
  }, [isFullscreen, isTauri]);

  const toggleFullscreen = () => {
    if (isTauri || typeof document === 'undefined') return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(error => {
        console.error('[useProjectorFullscreen] Falha ao sair da tela cheia:', error);
      });
      return;
    }
    void document.documentElement.requestFullscreen().catch(error => {
      console.error('[useProjectorFullscreen] Falha ao entrar em tela cheia:', error);
    });
  };

  return {
    isFullscreen: isTauri || isFullscreen.value,
    showFullscreenHint: !isTauri && !isFullscreen.value,
    toggleFullscreen,
  };
}
