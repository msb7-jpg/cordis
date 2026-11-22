/**
 * @module @slices/navigation/ui/components/ProjectorScreen
 * @description Telão completo de projeção HDMI integrando background em loop, Tema Global, calibração física, texto auto-fit e controles de saída.
 */

import { useRef, useEffect, useState } from 'react'
import type { ScreenState } from '@lumen/core'
import type { LiveStageState, LowerThirdAlert } from '@slices/stage/contracts/stage-contracts'
import { LowerThirdOverlay } from '@slices/stage/ui/components/LowerThirdOverlay'
import { BackgroundVideoLoop } from './BackgroundVideoLoop'
import { ForegroundTextDisplay } from './ForegroundTextDisplay'
import { CountdownOverlayDisplay } from './CountdownOverlayDisplay'
import {
  DEFAULT_PROJECTOR_CONFIG,
  mergeProjectorWithTheme,
  resolveEffectiveProjectionBackground,
  type GlobalThemeConfig,
  type ProjectorDisplayConfig,
} from '../../contracts/projector-contracts'

export interface ProjectorScreenProps {
  state: ScreenState
  stageState?: LiveStageState | null
  activeAlert?: LowerThirdAlert | null
  config?: ProjectorDisplayConfig
  globalTheme?: GlobalThemeConfig | null
  isPreview?: boolean
}

/**
 * Componente do telão HDMI com suporte integral à FSM, Tema Global, calibração de projetor e escalonamento proporcional 16:9 no modo preview.
 *
 * @param props - Propriedades contendo estado da tela, alertas, configuração da saída e tema global.
 * @returns Elemento JSX com a composição visual completa da projeção.
 */
export function ProjectorScreen({
  state,
  stageState = null,
  activeAlert = null,
  config = DEFAULT_PROJECTOR_CONFIG,
  globalTheme = null,
  isPreview = false,
}: ProjectorScreenProps) {
  const frozenStateRef = useRef<ScreenState>(state)
  const previewWrapperRef = useRef<HTMLDivElement | null>(null)
  const [previewScale, setPreviewScale] = useState(0.2)

  useEffect(() => {
    if (!state.outputControl.freeze) {
      frozenStateRef.current = state
    }
  }, [state])

  useEffect(() => {
    if (!isPreview) return
    const wrapper = previewWrapperRef.current
    if (!wrapper) return

    const updateScale = () => {
      const width = wrapper.clientWidth
      if (width > 0) {
        setPreviewScale(width / 1920)
      }
    }

    updateScale()
    const observer = new ResizeObserver(updateScale)
    observer.observe(wrapper)
    return () => observer.disconnect()
  }, [isPreview])

  const effectiveState = state.outputControl.freeze ? frozenStateRef.current : state
  const { outputControl, background, foreground, mode } = effectiveState
  const resolvedAlert = activeAlert ?? stageState?.activeAlert ?? null
  const effectiveConfig = mergeProjectorWithTheme(config, globalTheme)
  const effectiveBackground = resolveEffectiveProjectionBackground(background, mode, globalTheme)
  const calibration = effectiveConfig.calibration
  const calibrationTransform = `translate(${calibration.offsetX}px, ${calibration.offsetY}px) scale(${calibration.scaleX}, ${calibration.scaleY})`

  // 1. Blackout Total
  if (outputControl.blackout) {
    return (
      <div
        ref={previewWrapperRef}
        className="relative h-full w-full bg-black flex items-center justify-center select-none overflow-hidden"
      >
        {isPreview && (
          <span className="text-[10px] font-mono font-bold tracking-widest text-red-500/80 uppercase">
            BLACKOUT ATIVO
          </span>
        )}
      </div>
    )
  }

  const stageLayers = (
    <>
      {!outputControl.clearBg && mode !== 'PPTX' ? (
        <BackgroundVideoLoop
          background={effectiveBackground}
          crossfadeDurationMs={effectiveConfig.videoCrossfadeDurationMs}
          isPreview={isPreview}
          isFullscreenMedia={mode === 'MEDIA'}
        />
      ) : (
        <div className="absolute inset-0 bg-black" />
      )}

      {!outputControl.clearText && mode === 'COUNTDOWN' ? (
        <CountdownOverlayDisplay
          timer={stageState?.timer}
          foreground={foreground}
          config={effectiveConfig}
        />
      ) : (
        !outputControl.clearText &&
        mode !== 'MEDIA' && (
          <ForegroundTextDisplay
            foreground={foreground}
            mode={mode}
            config={effectiveConfig}
            isPreview={false}
          />
        )
      )}

      <LowerThirdOverlay alert={resolvedAlert} />
    </>
  )

  if (isPreview) {
    return (
      <div
        ref={previewWrapperRef}
        className="relative h-full w-full bg-black overflow-hidden select-none"
      >
        <div
          style={{
            width: '1920px',
            height: '1080px',
            transform: `scale(${previewScale})`,
            transformOrigin: 'top left',
          }}
          className="relative bg-black overflow-hidden"
        >
          <div
            style={{
              transform: calibrationTransform,
              transformOrigin: 'center center',
            }}
            className="relative h-full w-full"
          >
            {stageLayers}
          </div>
        </div>

        {outputControl.freeze && (
          <div className="absolute top-2 right-2 z-40 rounded bg-cyan-500/20 px-1.5 py-0.5 text-[9px] font-mono text-cyan-300 border border-cyan-500/30">
            CONGELADO
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="relative h-full w-full bg-black overflow-hidden select-none">
      <div
        style={{
          transform: calibrationTransform,
          transformOrigin: 'center center',
        }}
        className="relative h-full w-full"
      >
        {stageLayers}
      </div>
    </div>
  )
}
