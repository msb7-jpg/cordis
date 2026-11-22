/**
 * @module @ui/projector/ProjectorView
 * @description Janela dedicada de saída de projeção para o telão HDMI (/projector).
 *
 * ## Responsabilidades:
 * - Renderização em tela cheia sem barras de navegação ou cursor do mouse.
 * - Integração do ProjectorScreen com auto-fit, seamless loop, Lower Thirds e controles de saída.
 * - Suporte a atalhos imediatos diretamente da janela do projetor (F1 = Blackout, F2 = Ocultar Letra).
 */

import { useEffect } from 'react'
import type { ScreenState, ActionCommand } from '@lumen/core'
import type {
  GlobalThemeConfig,
  ProjectorDisplayConfig,
} from '@slices/navigation/contracts/projector-contracts'
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts'
import { ProjectorScreen } from '@slices/navigation/ui/components/ProjectorScreen'

export interface ProjectorViewProps {
  state: ScreenState
  stageState?: LiveStageState
  projectorConfig?: ProjectorDisplayConfig
  globalTheme?: GlobalThemeConfig
  dispatch?: (command: ActionCommand) => void
}

/**
 * Visualização pública do Projetor HDMI (/projector).
 *
 * @param props - Propriedades com o estado da tela, alertas de palco e despachante opcional.
 * @param props.state - Estado da tela compartilhado da FSM.
 * @param props.stageState - Estado sincronizado de alertas Lower Thirds.
 * @param props.projectorConfig - Configurações visuais e calibração física da saída.
 * @param props.globalTheme - Tema global padrão da projeção.
 * @param props.dispatch - Função de despacho de comandos de controle de saída e navegação.
 * @returns Elemento JSX em tela cheia.
 */
export function ProjectorView({
  state,
  stageState,
  projectorConfig,
  globalTheme,
  dispatch,
}: ProjectorViewProps) {
  useEffect(() => {
    document.title = 'LumenLite — Projetor HDMI'

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'F1' && dispatch) {
        event.preventDefault()
        dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'blackout' })
      } else if (event.key === 'F2' && dispatch) {
        event.preventDefault()
        dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target: 'clearText' })
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [dispatch])

  return (
    <div className="h-screen w-screen bg-black overflow-hidden cursor-none select-none">
      <ProjectorScreen
        state={state}
        stageState={stageState}
        activeAlert={stageState?.activeAlert ?? null}
        config={projectorConfig}
        globalTheme={globalTheme}
        isPreview={false}
      />
    </div>
  )
}
