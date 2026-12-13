/**
 * @module slices/navigation/ui/components/ProjectorScreen
 * @description Telão completo de projeção HDMI integrando background em loop, Tema Global, calibração física, texto auto-fit e controles de saída.
 */

import type { ScreenState } from '@lumen/core';
import type { LiveStageState, LowerThirdAlert } from '@slices/stage/contracts/stage-contracts';
import { LowerThirdOverlay } from '@slices/stage/ui/components/LowerThirdOverlay';
import { BackgroundVideoLoop } from './BackgroundVideoLoop';
import { ForegroundTextDisplay } from './ForegroundTextDisplay';
import { CountdownOverlayDisplay } from './CountdownOverlayDisplay';
import {
  DEFAULT_PROJECTOR_CONFIG,
  mergeProjectorWithTheme,
  resolveEffectiveProjectionBackground,
  type GlobalThemeConfig,
  type ProjectorDisplayConfig,
} from '../../contracts/projector-contracts';
import { useProjectorPreview } from '../hooks/useProjectorPreview';

/**
 * Propriedades do componente do telão de projeção HDMI.
 */
interface ProjectorScreenProps {
  state: ScreenState;
  stageState?: LiveStageState | null;
  activeAlert?: LowerThirdAlert | null;
  config?: ProjectorDisplayConfig;
  globalTheme?: GlobalThemeConfig | null;
  isPreview?: boolean;
}

interface ProjectorStageLayersProps {
  clearBg: boolean;
  clearText: boolean;
  mode: ScreenState['mode'];
  effectiveBackground: ScreenState['background'];
  foreground: ScreenState['foreground'];
  effectiveConfig: ProjectorDisplayConfig;
  stageState: LiveStageState | null;
  resolvedAlert: LowerThirdAlert | null;
  isPreview: boolean;
}

function ProjectorForegroundLayer({
  clearText,
  mode,
  foreground,
  effectiveConfig,
  stageState,
}: Pick<ProjectorStageLayersProps, 'clearText' | 'mode' | 'foreground' | 'effectiveConfig' | 'stageState'>) {
  if (clearText) return null;
  if (mode === 'COUNTDOWN') {
    return <CountdownOverlayDisplay timer={stageState?.timer} foreground={foreground} config={effectiveConfig} />;
  }
  if (mode === 'MEDIA') return null;
  return <ForegroundTextDisplay foreground={foreground} mode={mode} config={effectiveConfig} isPreview={false} />;
}

function ProjectorStageLayers(props: ProjectorStageLayersProps) {
  const showBackground = !props.clearBg && props.mode !== 'PPTX';
  return (
    <>
      {showBackground ? (
        <BackgroundVideoLoop
          background={props.effectiveBackground}
          crossfadeDurationMs={props.effectiveConfig.videoCrossfadeDurationMs}
          isPreview={props.isPreview}
          isFullscreenMedia={props.mode === 'MEDIA'}
        />
      ) : (
        <div className="absolute inset-0 bg-black" />
      )}

      <ProjectorForegroundLayer
        clearText={props.clearText}
        mode={props.mode}
        foreground={props.foreground}
        effectiveConfig={props.effectiveConfig}
        stageState={props.stageState}
      />

      <LowerThirdOverlay alert={props.resolvedAlert} />
    </>
  );
}

/**
 * Componente do telão HDMI com suporte integral à FSM, Tema Global, calibração de projetor e escalonamento proporcional 16:9 no modo preview.
 */
export function ProjectorScreen({
  state,
  stageState = null,
  activeAlert = null,
  config = DEFAULT_PROJECTOR_CONFIG,
  globalTheme = null,
  isPreview = false,
}: ProjectorScreenProps) {
  const { effectiveState, previewWrapperRef, previewScale } = useProjectorPreview(state, isPreview);
  const { outputControl, background, foreground, mode } = effectiveState;
  const resolvedAlert = activeAlert ?? stageState?.activeAlert ?? null;
  const effectiveConfig = mergeProjectorWithTheme(config, globalTheme);
  const effectiveBackground = resolveEffectiveProjectionBackground(background, mode, globalTheme);
  const { offsetX, offsetY, scaleX, scaleY } = effectiveConfig.calibration;
  const calibrationTransform = `translate(${offsetX}px, ${offsetY}px) scale(${scaleX}, ${scaleY})`;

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
    );
  }

  const calibratedStage = (
    <div
      style={{ transform: calibrationTransform, transformOrigin: 'center center' }}
      className="relative h-full w-full"
    >
      <ProjectorStageLayers
        clearBg={outputControl.clearBg}
        clearText={outputControl.clearText}
        mode={mode}
        effectiveBackground={effectiveBackground}
        foreground={foreground}
        effectiveConfig={effectiveConfig}
        stageState={stageState}
        resolvedAlert={resolvedAlert}
        isPreview={isPreview}
      />
    </div>
  );

  if (!isPreview) {
    return <div className="relative h-full w-full bg-black overflow-hidden select-none">{calibratedStage}</div>;
  }

  return (
    <div ref={previewWrapperRef} className="relative h-full w-full bg-black overflow-hidden select-none">
      <div
        style={{
          width: '1920px',
          height: '1080px',
          transform: `scale(${previewScale})`,
          transformOrigin: 'top left',
        }}
        className="relative bg-black overflow-hidden"
      >
        {calibratedStage}
      </div>

      {outputControl.freeze && (
        <div className="absolute top-2 right-2 z-40 rounded bg-cyan-500/20 px-1.5 py-0.5 text-[9px] font-mono text-cyan-300 border border-cyan-500/30">
          CONGELADO
        </div>
      )}
    </div>
  );
}
