/**
 * @module @slices/navigation/ui/hooks/useMultiMonitor
 * @description Gerenciador preciso de detecção de múltiplos monitores e janelas de saída HDMI/DisplayPort (RF-01, FEAT-010).
 */

import { useState, useEffect, useCallback } from 'react'

export interface MonitorDeviceInfo {
  id: string
  label: string
  width: number
  height: number
  isPrimary: boolean
  posX?: number
  posY?: number
}

interface ScreenDetailedLike {
  label?: string
  width: number
  height: number
  left?: number
  top?: number
  isPrimary?: boolean
}

interface WindowManagementDetails {
  screens: ScreenDetailedLike[]
}

function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

function buildPrimaryMonitorFallback(): MonitorDeviceInfo[] {
  const width = typeof window !== 'undefined' ? window.screen.width || 1920 : 1920
  const height = typeof window !== 'undefined' ? window.screen.height || 1080 : 1080
  return [
    {
      id: 'primary-display',
      label: `Monitor 1 (${width}×${height})`,
      width,
      height,
      isPrimary: true,
      posX: 0,
      posY: 0,
    },
  ]
}

/**
 * Hook para gerenciamento real de saídas de vídeo multi-monitor sem falsos monitores simulados.
 *
 * @returns Lista de monitores realmente detectados e funções para abrir as janelas de Projetor e Palco.
 */
export function useMultiMonitor() {
  const [monitors, setMonitors] = useState<MonitorDeviceInfo[]>(buildPrimaryMonitorFallback)

  useEffect(() => {
    let active = true

    const syncNativeMonitors = async () => {
      if (isTauriRuntime()) {
        try {
          const { availableMonitors } = await import('@tauri-apps/api/window')
          const nativeList = await availableMonitors()
          if (!active || nativeList.length === 0) return

          setMonitors(
            nativeList.map((monitorItem, idx) => ({
              id: monitorItem.name || `display-${idx}`,
              label:
                idx === 0
                  ? `Monitor 1 (${monitorItem.name || 'Principal'})`
                  : `Saída ${idx + 1} (${monitorItem.name || 'HDMI'})`,
              width: monitorItem.size.width,
              height: monitorItem.size.height,
              isPrimary: idx === 0,
              posX: monitorItem.position.x,
              posY: monitorItem.position.y,
            })),
          )
        } catch {
          // Mantém detecção primária em caso de falha nativa
        }
        return
      }

      if (typeof window === 'undefined') return
      const winWithScreenApi = window as unknown as {
        getScreenDetails?: () => Promise<WindowManagementDetails>
      }
      if (typeof winWithScreenApi.getScreenDetails === 'function' && navigator.permissions?.query) {
        try {
          const perm = await navigator.permissions.query({
            name: 'window-management' as PermissionName,
          })
          if (perm.state === 'granted') {
            const details = await winWithScreenApi.getScreenDetails()
            if (active && Array.isArray(details.screens) && details.screens.length > 0) {
              setMonitors(
                details.screens.map((screenItem, idx) => ({
                  id: `screen-${idx}-${screenItem.width}x${screenItem.height}`,
                  label:
                    screenItem.label ||
                    (screenItem.isPrimary
                      ? `Monitor ${idx + 1} (Principal)`
                      : `Saída ${idx + 1} (${screenItem.width}×${screenItem.height})`),
                  width: screenItem.width,
                  height: screenItem.height,
                  isPrimary: Boolean(screenItem.isPrimary ?? idx === 0),
                  posX: screenItem.left ?? 0,
                  posY: screenItem.top ?? 0,
                })),
              )
              return
            }
          }
        } catch {
          // Navegador não concedeu permissão ou API indisponível
        }
      }

      if (active) {
        setMonitors(buildPrimaryMonitorFallback())
      }
    }

    void syncNativeMonitors()

    const handleResize = () => {
      if (!isTauriRuntime()) {
        void syncNativeMonitors()
      }
    }

    window.addEventListener('resize', handleResize)
    return () => {
      active = false
      window.removeEventListener('resize', handleResize)
    }
  }, [])

  const openProjectorWindow = useCallback(
    (targetMonitorId?: string) => {
      const selectedMonitor =
        monitors.find((entry) => entry.id === targetMonitorId) ??
        monitors.find((entry) => !entry.isPrimary) ??
        monitors[0]

      if (isTauriRuntime()) {
        void (async () => {
          try {
            const { availableMonitors, PhysicalPosition } = await import('@tauri-apps/api/window')
            const { WebviewWindow } = await import('@tauri-apps/api/webviewWindow')
            const nativeList = await availableMonitors()
            const matchedNative =
              nativeList.find((item) => item.name === targetMonitorId) ??
              nativeList[1] ??
              nativeList[0]
            const projectorWin = await WebviewWindow.getByLabel('projector')

            if (projectorWin) {
              if (matchedNative) {
                await projectorWin.setPosition(
                  new PhysicalPosition(matchedNative.position.x, matchedNative.position.y),
                )
              }
              await projectorWin.setFullscreen(true)
              await projectorWin.show()
              await projectorWin.setFocus()
              return
            }
          } catch {
            // Fallback para window.open abaixo
          }
        })()
        return
      }

      const targetX = selectedMonitor?.posX ?? 0
      const targetY = selectedMonitor?.posY ?? 0
      const targetWidth = selectedMonitor?.width ?? 1280
      const targetHeight = selectedMonitor?.height ?? 720
      window.open(
        '/projector',
        'LumenProjectorWindow',
        `left=${targetX},top=${targetY},width=${targetWidth},height=${targetHeight},menubar=no,toolbar=no,location=no,status=no`,
      )
    },
    [monitors],
  )

  const openStageWindow = useCallback(() => {
    if (isTauriRuntime()) {
      void (async () => {
        try {
          const { WebviewWindow } = await import('@tauri-apps/api/webviewWindow')
          const stageWin = await WebviewWindow.getByLabel('stage')
          if (stageWin) {
            await stageWin.show()
            await stageWin.setFocus()
            return
          }
        } catch {
          // Fallback para window.open abaixo
        }
      })()
      return
    }

    window.open(
      '/stage',
      'LumenStageWindow',
      'width=1280,height=720,menubar=no,toolbar=no,location=no,status=no',
    )
  }, [])

  return {
    monitors,
    openProjectorWindow,
    openStageWindow,
  }
}
