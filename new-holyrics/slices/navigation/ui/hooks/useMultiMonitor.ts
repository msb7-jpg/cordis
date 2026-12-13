/**
 * @module slices/navigation/ui/hooks/useMultiMonitor
 * @description Gerenciador preciso de detecção de múltiplos monitores e janelas de saída HDMI/DisplayPort (RF-01, FEAT-010).
 */

import { useEffect, useCallback } from 'react';
import { useSignal } from '@preact/signals-react';
import {
  buildPrimaryMonitorFallback,
  detectAvailableMonitors,
  isTauriRuntime,
  type MonitorDeviceInfo,
} from './monitor-detection';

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
    const matchedNative = nativeList.find(item => item.name === targetMonitorId) ?? nativeList[1] ?? nativeList[0];
    const projectorWin = await WebviewWindow.getByLabel('projector');
    if (!projectorWin) return;

    if (matchedNative) {
      await projectorWin.setPosition(new PhysicalPosition(matchedNative.position.x, matchedNative.position.y));
    }
    await projectorWin.setFullscreen(true);
    await projectorWin.show();
    await projectorWin.setFocus();
  } catch {
    // Falha nativa ignorada para preservar estabilidade da janela
  }
}

function openBrowserProjectorWindow(selectedMonitor?: MonitorDeviceInfo): void {
  const targetX = selectedMonitor?.posX ?? 0;
  const targetY = selectedMonitor?.posY ?? 0;
  const targetWidth = selectedMonitor?.width ?? 1280;
  const targetHeight = selectedMonitor?.height ?? 720;
  window.open(
    '/projector',
    'LumenProjectorWindow',
    `left=${targetX},top=${targetY},width=${targetWidth},height=${targetHeight},menubar=no,toolbar=no,location=no,status=no`,
  );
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
        } catch {
          // Falha nativa ignorada para preservar estabilidade da janela
        }
      })();
      return;
    }

    window.open('/stage', 'LumenStageWindow', 'width=1280,height=720,menubar=no,toolbar=no,location=no,status=no');
  }, []);

  return {
    monitors: monitors.value,
    openProjectorWindow,
    openStageWindow,
  };
}
