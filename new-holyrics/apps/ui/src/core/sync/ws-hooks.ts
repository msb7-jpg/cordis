/**
 * @module @ui/core/sync/ws-hooks
 * @description Hooks reativos do React 19 conectados ao store WebSocket via useSyncExternalStore.
 */

import { useSyncExternalStore, useCallback } from 'react'
import type { ActionCommand, ScreenState } from '@lumen/core'
import type {
  GlobalThemeConfig,
  ProjectorDisplayConfig,
} from '@slices/navigation/contracts/projector-contracts'
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts'
import { wsStore } from './ws-client'

/**
 * Retorna o ScreenState atual da FSM de projeção sincronizado em tempo real.
 *
 * @returns Estado da projeção (background, foreground, controles de saída, modo).
 */
export function useScreenState(): ScreenState {
  return useSyncExternalStore(wsStore.subscribeState, wsStore.getSnapshot)
}

/**
 * Retorna o LiveStageState atual (alertas Lower Thirds, cronômetro e recado de púlpito).
 *
 * @returns Estado de palco e alertas em tempo real.
 */
export function useStageState(): LiveStageState {
  return useSyncExternalStore(wsStore.subscribeStageState, wsStore.getStageSnapshot)
}

/**
 * Retorna a configuração sincronizada de saída e calibração física do projetor.
 *
 * @returns Configuração do projetor HDMI.
 */
export function useProjectorConfig(): ProjectorDisplayConfig {
  return useSyncExternalStore(
    wsStore.subscribeProjectorConfig,
    wsStore.getProjectorConfigSnapshot,
  )
}

/**
 * Retorna o Tema Global de projeção sincronizado em tempo real.
 *
 * @returns Tema Global de projeção.
 */
export function useGlobalTheme(): GlobalThemeConfig {
  return useSyncExternalStore(wsStore.subscribeGlobalTheme, wsStore.getGlobalThemeSnapshot)
}

/**
 * Retorna se o cliente está ativamente conectado ao Daemon local.
 *
 * @returns Booleano indicando integridade da conexão WebSocket.
 */
export function useWsConnected(): boolean {
  return useSyncExternalStore(wsStore.subscribeConnection, wsStore.getConnectionSnapshot)
}

/**
 * Retorna a função de despacho de comandos tipados para a FSM.
 *
 * @returns Função dispatch(command).
 */
export function useCommandDispatch(): (command: ActionCommand) => void {
  return useCallback((command: ActionCommand) => {
    wsStore.dispatch(command)
  }, [])
}
