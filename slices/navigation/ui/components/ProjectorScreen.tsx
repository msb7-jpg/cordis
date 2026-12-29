/**
 * @module slices/navigation/ui/components/ProjectorScreen
 * @description Telão completo de projeção HDMI integrando background em loop, Tema Global, calibração física, texto auto-fit e controles de saída.
 */

import type { ScreenState } from '@cordis/core';
import type { LiveStageState, LowerThirdAlert } from '@slices/stage/contracts/stage-contracts';
import { LowerThirdOverlay } from '@slices/stage/ui/components/LowerThirdOverlay';
import { OverlayPresence, PresencePanel } from '@ui/components/ui/motion/presence-primitives';
import { Surface } from '@ui/components/ui/surface';
import { BackgroundVideoLoop } from './BackgroundVideoLoop';
import { BlackoutOverlay } from './BlackoutOverlay';
import { ForegroundTextDisplay } from './ForegroundTextDisplay';
import { FrostBorderOverlay } from './FrostBorderOverlay';
import { CountdownOverlayDisplay } from './CountdownOverlayDisplay';
import {
  DEFAULT_PROJECTOR_CONFIG,
  mergeProjectorWithTheme,
  resolveEffectiveProjectionBackground,
  type GlobalThemeConfig,
  type ProjectorDisplayConfig,
} from '../../contracts/projector-contracts';
import { useBlackoutOverlay } from '../hooks/useBlackoutOverlay';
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
  const isPptxImageSlide = mode === 'PPTX' && Boolean(foreground.imageUrl);
  const isHidden = (clearText && !isPptxImageSlide) || mode === 'MEDIA';
  const layerKey = `${mode}:${foreground.slideIndex}:${foreground.reference ?? ''}:${foreground.imageUrl ?? ''}:${foreground.content.join('|')}`;
  const body =
    mode === 'COUNTDOWN' ? (
      <CountdownOverlayDisplay timer={stageState?.timer} foreground={foreground} config={effectiveConfig} />
    ) : (
      <ForegroundTextDisplay foreground={foreground} mode={mode} config={effectiveConfig} isPreview={false} />
    );

  return (
    <OverlayPresence isOpen={!isHidden} contentKey="projector-fg" anchor="none" className="absolute inset-0 z-30">
      <PresencePanel contentKey={layerKey} speed="micro" mode="sync" className="h-full w-full">
        {body}
      </PresencePanel>
    </OverlayPresence>
  );
}

function ProjectorStageLayers(props: ProjectorStageLayersProps) {
  const isPptxTextFallback = props.mode === 'PPTX' && !props.foreground.imageUrl;
  const showBackground = !props.clearBg && (props.mode !== 'PPTX' || (props.clearText && isPptxTextFallback));
  const showLegibilityScrim =
    showBackground &&
    !props.clearText &&
    props.mode !== 'MEDIA' &&
    props.mode !== 'EMPTY' &&
    props.effectiveBackground.type !== 'color' &&
    props.foreground.content.length > 0;

  return (
    <>
      {showBackground ? (
        <BackgroundVideoLoop
          background={props.effectiveBackground}
          crossfadeDurationMs={props.effectiveConfig.videoCrossfadeDurationMs}
          isPreview={props.isPreview}
          isFullscreenMedia={props.mode === 'MEDIA'}
          useBlurFill={props.mode === 'MEDIA' || props.mode === 'EMPTY'}
        />
      ) : (
        <Surface tone="scrim" className="absolute inset-0" />
      )}

      {showLegibilityScrim && (
        <div
          aria-hidden="true"
          data-testid="projector-legibility-scrim"
          className="pointer-events-none absolute inset-0 z-20"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(0,0,0,0.52) 0%, rgba(0,0,0,0.34) 65%, rgba(0,0,0,0.58) 100%)',
          }}
        />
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
  const stageWidth = config.resolution.width;
  const stageHeight = config.resolution.height;
  const { effectiveState, previewWrapperRef, previewScale } = useProjectorPreview(state, isPreview, stageWidth);
  const { outputControl, background, foreground, mode } = effectiveState;
  const { overlayRef, isFullyBlackedOut } = useBlackoutOverlay(state.outputControl.blackout);
  const resolvedAlert = activeAlert ?? stageState?.activeAlert ?? null;
  const effectiveConfig = mergeProjectorWithTheme(config, globalTheme);
  const effectiveBackground = resolveEffectiveProjectionBackground(background, mode, globalTheme);
  const { offsetX, offsetY, scaleX, scaleY } = effectiveConfig.calibration;
  const calibrationTransform = `translate(${offsetX}px, ${offsetY}px) scale(${scaleX}, ${scaleY})`;
  const wallpaperLayer = resolveEffectiveProjectionBackground(effectiveBackground, 'EMPTY', globalTheme);

  const calibratedStage = !isFullyBlackedOut && (
    <div
      style={{ transform: calibrationTransform, transformOrigin: 'center center' }}
      className="relative h-full w-full"
    >
      {outputControl.showWallpaper ? (
        <>
          <BackgroundVideoLoop
            background={wallpaperLayer}
            crossfadeDurationMs={effectiveConfig.videoCrossfadeDurationMs}
            isPreview={isPreview}
            isFullscreenMedia
          />
          <LowerThirdOverlay alert={resolvedAlert} />
        </>
      ) : (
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
          width: `${stageWidth}px`,
          height: `${stageHeight}px`,
          transform: `translateZ(0) scale(${previewScale})`,
          transformOrigin: 'top left',
          backfaceVisibility: 'hidden',
          willChange: 'transform',
        }}
        className="relative"
      >
        {calibratedStage}
      </Surface>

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
