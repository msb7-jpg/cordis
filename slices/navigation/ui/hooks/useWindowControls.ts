/**
 * @module slices/navigation/ui/hooks/useWindowControls
 * @description Controlador headless dos botões de janela (minimizar, maximizar/restaurar e fechar) no runtime desktop Tauri.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import { mediaPlaybackStore } from '@slices/media/ui/store/media-playback-store';
import { confirmDialog } from '@ui/core/dialog/dialog-store';
import { allowNextUnload } from '@ui/core/platform/reload-guard';
import { wsStore } from '@ui/core/sync/ws-client';
import { isTauriRuntime } from '../utils/monitor-detection';

/**
 * Estado e ações de controle da janela principal quando em execução no Tauri.
 */
interface WindowControlsState {
  isTauri: boolean;
  isMaximized: boolean;
  minimize: () => void;
  toggleMaximize: () => void;
  close: () => void;
}

/**
 * Monitora o estado maximizado da janela Tauri atual e expõe comandos de janela.
 *
 * @returns Flag `isTauri`, estado `isMaximized` e handlers `minimize`, `toggleMaximize` e `close`.
 */
export function useWindowControls(): WindowControlsState {
  const isTauri = isTauriRuntime();
  const isMaximized = useSignal(false);

  useEffect(() => {
    if (!isTauri) {
      return;
    }

    let cancelled = false;
    let unlistenResize: (() => void) | undefined;

    const bindWindowState = async () => {
      try {
        const { getCurrentWindow } = await import('@tauri-apps/api/window');
        const currentWindow = getCurrentWindow();
        const initialMaximized = await currentWindow.isMaximized();
        if (!cancelled) {
          isMaximized.value = initialMaximized;
        }
        const stopListening = await currentWindow.onResized(() => {
          void currentWindow
            .isMaximized()
            .then(nextMaximized => {
              if (!cancelled) {
                isMaximized.value = nextMaximized;
              }
            })
            .catch(error => {
              console.error('[useWindowControls] Falha ao consultar estado maximizado:', error);
            });
        });
        if (cancelled) {
          stopListening();
        } else {
          unlistenResize = stopListening;
        }
      } catch (error) {
        console.error('[useWindowControls] Falha ao inicializar controles da janela:', error);
      }
    };

    void bindWindowState();

    return () => {
      cancelled = true;
      unlistenResize?.();
    };
  }, [isMaximized, isTauri]);

  const minimize = () => {
    if (!isTauri) return;
    void import('@tauri-apps/api/window')
      .then(({ getCurrentWindow }) => getCurrentWindow().minimize())
      .catch(error => {
        console.error('[useWindowControls] Falha ao minimizar janela:', error);
      });
  };

  const toggleMaximize = () => {
    if (!isTauri) return;
    void import('@tauri-apps/api/window')
      .then(({ getCurrentWindow }) => getCurrentWindow().toggleMaximize())
      .catch(error => {
        console.error('[useWindowControls] Falha ao alternar maximização:', error);
      });
  };

  const close = () => {
    if (!isTauri) return;
    const executeClose = () => {
      allowNextUnload();
      void import('@tauri-apps/api/window')
        .then(({ getCurrentWindow }) => getCurrentWindow().close())
        .catch(error => {
          console.error('[useWindowControls] Falha ao fechar janela:', error);
        });
    };

    const isAudioPlaying = mediaPlaybackStore.getSnapshot().isAudioPlaying;
    const isProjecting = wsStore.getSnapshot().mode !== 'EMPTY';
    if (!isAudioPlaying && !isProjecting) {
      executeClose();
      return;
    }

    const description = isAudioPlaying
      ? 'O áudio de fundo em reprodução será interrompido imediatamente. Deseja realmente fechar o aplicativo?'
      : 'Há uma apresentação em andamento. Deseja realmente fechar a janela do operador?';

    void confirmDialog({
      title: 'Fechar o Cordis?',
      description,
      icon: 'alert',
      confirmLabel: 'Fechar mesmo assim',
      cancelLabel: 'Continuar ao vivo',
      destructive: isAudioPlaying,
    }).then(confirmed => {
      if (confirmed) executeClose();
    });
  };

  return {
    isTauri,
    isMaximized: isMaximized.value,
    minimize,
    toggleMaximize,
    close,
  };
}
