/**
 * @module slices/navigation/ui/hooks/useMultiMonitor
 * @description Gerenciador preciso de detecção de múltiplos monitores e janelas de saída HDMI/DisplayPort (RF-01, FEAT-010).
 */

import { useEffect, useCallback, useRef } from 'react';
import { useSignal } from '@preact/signals-react';
import {
  buildPrimaryMonitorFallback,
  detectAvailableMonitors,
  isTauriRuntime,
  resolveTauriMonitorId,
  type MonitorDeviceInfo,
} from '../utils/monitor-detection';

export type { MonitorDeviceInfo };

function selectTargetMonitor(
  currentMonitors: MonitorDeviceInfo[],
  targetMonitorId?: string,
): MonitorDeviceInfo | undefined {
  return (
    currentMonitors.find(entry => entry.id === targetMonitorId) ??
    currentMonitors.find(entry => !entry.isPrimary) ??
    currentMonitors[0]
  );
}

async function openTauriProjectorWindow(targetMonitorId?: string): Promise<void> {
  try {
    const { availableMonitors, PhysicalPosition } = await import('@tauri-apps/api/window');
    const { WebviewWindow } = await import('@tauri-apps/api/webviewWindow');
    const nativeList = await availableMonitors();
    const matchedNative =
      nativeList.find((item, idx) => resolveTauriMonitorId(item.name, idx) === targetMonitorId) ??
      nativeList[1] ??
      nativeList[0];
    const projectorWin = await WebviewWindow.getByLabel('projector');
    if (!projectorWin) return;

    await projectorWin.show();
    if (matchedNative) {
      await projectorWin.setPosition(new PhysicalPosition(matchedNative.position.x, matchedNative.position.y));
    }
    await projectorWin.setFullscreen(true);
    await projectorWin.setFocus();
  } catch (error) {
    console.error('[useMultiMonitor] Falha ao abrir janela do projetor Tauri:', error);
  }
}

function openBrowserProjectorWindow(selectedMonitor?: MonitorDeviceInfo): void {
  const targetX = selectedMonitor?.posX ?? 0;
  const targetY = selectedMonitor?.posY ?? 0;
  const targetWidth = selectedMonitor?.width ?? 1280;
  const targetHeight = selectedMonitor?.height ?? 720;
  const popup = window.open(
    '/projector',
    'CordisProjectorWindow',
    `left=${targetX},top=${targetY},width=${targetWidth},height=${targetHeight},menubar=no,toolbar=no,location=no,status=no`,
  );
  popup?.focus();
}

/**
 * Hook para gerenciamento real de saídas de vídeo multi-monitor sem falsos monitores simulados.
 *
 * @returns Lista de monitores realmente detectados e funções para abrir as janelas de Projetor e Palco.
 */
export function useMultiMonitor() {
  const monitors = useSignal<MonitorDeviceInfo[]>(buildPrimaryMonitorFallback());

  useEffect(() => {
    let active = true;

    const syncNativeMonitors = async () => {
      const detected = await detectAvailableMonitors();
      if (active) {
        monitors.value = detected;
      }
    };

    void syncNativeMonitors();

    const handleResize = () => {
      if (!isTauriRuntime()) {
        void syncNativeMonitors();
      }
    };

    window.addEventListener('resize', handleResize);
    return () => {
      active = false;
      window.removeEventListener('resize', handleResize);
    };
  }, [monitors]);

  const openProjectorWindow = useCallback(
    (targetMonitorId?: string) => {
      if (isTauriRuntime()) {
        void openTauriProjectorWindow(targetMonitorId);
        return;
      }
      const selectedMonitor = selectTargetMonitor(monitors.value, targetMonitorId);
      openBrowserProjectorWindow(selectedMonitor);
      void detectAvailableMonitors(true).then(detected => {
        monitors.value = detected;
      });
    },
    [monitors],
  );

  const openStageWindow = useCallback(() => {
    if (isTauriRuntime()) {
      void (async () => {
        try {
          const { WebviewWindow } = await import('@tauri-apps/api/webviewWindow');
          const stageWin = await WebviewWindow.getByLabel('stage');
          if (stageWin) {
            await stageWin.show();
            await stageWin.setFocus();
          }
        } catch (error) {
          console.error('[useMultiMonitor] Falha ao abrir janela de palco Tauri:', error);
        }
      })();
      return;
    }

    window.open('/stage', 'CordisStageWindow', 'width=1280,height=720,menubar=no,toolbar=no,location=no,status=no');
  }, []);

  return {
    monitors: monitors.value,
    openProjectorWindow,
    openStageWindow,
  };
}

/**
 * Abre automaticamente a janela do projetor em tela cheia no 2º monitor no boot do Tauri,
 * exibindo o papel de parede configurado sem roubar foco do operador (paridade com `WallpaperView`).
 *
 * @param enabled - Indica se `autoPresentOnSecondary` está habilitado.
 * @param targetMonitorId - Monitor preferencial salvo nas configurações.
 */
export function useAutoPresentSecondary(enabled: boolean, targetMonitorId?: string): void {
  const attemptedRef = useRef(false);

  useEffect(() => {
    if (!enabled || attemptedRef.current || !isTauriRuntime()) return;
    const timer = window.setTimeout(() => {
      if (attemptedRef.current) return;
      attemptedRef.current = true;
      void (async () => {
        try {
          const { invoke } = await import('@tauri-apps/api/core');
          await invoke<boolean>('show_projector_on_secondary', {
            targetMonitorId: targetMonitorId ?? null,
          });
        } catch (error) {
          console.error('[useAutoPresentSecondary] Falha ao abrir projetor no 2º monitor:', error);
        }
      })();
    }, 600);
    return () => window.clearTimeout(timer);
  }, [enabled, targetMonitorId]);
}
