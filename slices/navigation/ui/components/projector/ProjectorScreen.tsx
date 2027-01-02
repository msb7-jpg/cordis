/**
 * @module slices/navigation/ui/components/ProjectorScreen
 * @description Telão completo de projeção HDMI integrando background em loop, Tema Global, calibração física e controles de saída.
 */

import type { ScreenState } from '@cordis/core';
import type { LiveStageState, LowerThirdAlert } from '@slices/stage/contracts/stage-contracts';
import { LowerThirdOverlay } from '@slices/stage/ui/components/shell/LowerThirdOverlay';
import { Surface } from '@ui/components/ui/surface';
import {
  DEFAULT_PROJECTOR_CONFIG,
  mergeProjectorWithTheme,
  resolveEffectiveProjectionBackground,
  type GlobalThemeConfig,
  type ProjectorDisplayConfig,
} from '../../../contracts/projector-contracts';
import { useBlackoutOverlay } from '../../hooks/useBlackoutOverlay';
import { useProjectorPreview } from '../../hooks/useProjectorPreview';
import { BackgroundVideoLoop } from './BackgroundVideoLoop';
import { BlackoutOverlay } from './BlackoutOverlay';
import { FrostBorderOverlay } from './FrostBorderOverlay';
import { ProjectorStageLayers } from './ProjectorStageLayers';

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
  /** Exibe moldura pontilhada indicando a margem segura proporcional à largura do estágio (apenas em preview). */
  showSafeAreaGuide?: boolean;
  /** Desativa emissão/escuta de telemetria de vídeo (ex.: previews móveis `/remote/*`). */
  disableMediaTelemetry?: boolean;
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
  showSafeAreaGuide = false,
  disableMediaTelemetry = false,
}: ProjectorScreenProps) {
  const { effectiveState, previewWrapperRef, previewScale } = useProjectorPreview(
    state,
    isPreview,
    config.resolution.width,
  );
  const { outputControl, background, foreground, mode } = effectiveState;
  const { overlayRef, isFullyBlackedOut } = useBlackoutOverlay(state.outputControl.blackout);
  const resolvedAlert = activeAlert ?? stageState?.activeAlert ?? null;
  const effectiveConfig = mergeProjectorWithTheme(config, globalTheme);
  const effectiveBackground = resolveEffectiveProjectionBackground(background, mode, globalTheme);
  const { offsetX, offsetY, scaleX, scaleY } = effectiveConfig.calibration;
  const wallpaperLayer = resolveEffectiveProjectionBackground(effectiveBackground, 'EMPTY', globalTheme);
  const isFullscreenVideo = mode === 'MEDIA' && effectiveBackground.type === 'video';
  const overlayPaused = state.outputControl.blackout || outputControl.showWallpaper;

  const calibratedStage = (!isFullyBlackedOut || isFullscreenVideo) && (
    <div
      style={{
        transform: `translate(${offsetX}px, ${offsetY}px) scale(${scaleX}, ${scaleY})`,
        transformOrigin: 'center center',
      }}
      className="relative h-full w-full"
    >
      {(!outputControl.showWallpaper || isFullscreenVideo) && (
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
          projectedAt={effectiveState.projectedAt}
          overlayPaused={overlayPaused}
          disableMediaTelemetry={disableMediaTelemetry}
        />
      )}
      {outputControl.showWallpaper && (
        <div className="absolute inset-0 z-40">
          <BackgroundVideoLoop
            background={wallpaperLayer}
            crossfadeDurationMs={effectiveConfig.videoCrossfadeDurationMs}
            isPreview={isPreview}
            useBlurFill
            disableMediaTelemetry
          />
          <LowerThirdOverlay alert={resolvedAlert} />
        </div>
      )}
    </div>
  );

  if (!isPreview) {
    return (
      <Surface tone="scrim" overflow="hidden" className="relative h-full w-full select-none">
        {calibratedStage}
        <BlackoutOverlay
          overlayRef={overlayRef}
          isBlackout={state.outputControl.blackout}
          isFullyBlackedOut={isFullyBlackedOut}
          isPreview={false}
        />
      </Surface>
    );
  }

  return (
    <Surface ref={previewWrapperRef} tone="scrim" overflow="hidden" className="relative h-full w-full select-none">
      <Surface
        tone="scrim"
        overflow="hidden"
        style={{
          width: `${config.resolution.width}px`,
          height: `${config.resolution.height}px`,
          transform: `translateZ(0) scale(${previewScale})`,
          transformOrigin: 'top left',
          backfaceVisibility: 'hidden',
          willChange: 'transform',
        }}
        className="relative"
      >
        {calibratedStage}
      </Surface>

      {showSafeAreaGuide && (
        <div
          data-testid="safe-area-guide"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30"
          style={{ padding: `${effectiveConfig.safeAreaMarginPercent}%` }}
        >
          <Surface tone="transparent" border="dashed" radius="sm" className="h-full w-full" />
        </div>
      )}

      <FrostBorderOverlay isFrozen={state.outputControl.freeze} />
      <BlackoutOverlay
        overlayRef={overlayRef}
        isBlackout={state.outputControl.blackout}
        isFullyBlackedOut={isFullyBlackedOut}
        isPreview
      />
    </Surface>
  );
}
