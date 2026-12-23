/**
 * @module slices/navigation/ui/hooks/useWindowControls
 * @description Controlador headless dos botões de janela (minimizar, maximizar/restaurar e fechar) no runtime desktop Tauri.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import { isTauriRuntime } from './monitor-detection';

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
    void import('@tauri-apps/api/window')
      .then(({ getCurrentWindow }) => getCurrentWindow().close())
      .catch(error => {
        console.error('[useWindowControls] Falha ao fechar janela:', error);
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
