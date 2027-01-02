/**
 * @module slices/navigation/ui/components/ProjectorStageLayers
 * @description Camadas visuais de fundo, scrim de legibilidade, texto direto e lower-third do telão HDMI.
 */

import type { ScreenState } from '@cordis/core';
import type { LiveStageState, LowerThirdAlert } from '@slices/stage/contracts/stage-contracts';
import { LowerThirdOverlay } from '@slices/stage/ui/components/shell/LowerThirdOverlay';
import { OverlayPresence } from '@ui/components/ui/motion/presence-primitives';
import { Surface } from '@ui/components/ui/surface';
import type { ProjectorDisplayConfig } from '../../../contracts/projector-contracts';
import { BackgroundVideoLoop } from './BackgroundVideoLoop';
import { CountdownOverlayDisplay } from './CountdownOverlayDisplay';
import { ForegroundTextDisplay } from './ForegroundTextDisplay';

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
  projectedAt?: number | null;
  overlayPaused?: boolean;
  disableMediaTelemetry?: boolean;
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
  const body =
    mode === 'COUNTDOWN' ? (
      <CountdownOverlayDisplay timer={stageState?.timer} foreground={foreground} config={effectiveConfig} />
    ) : (
      <ForegroundTextDisplay foreground={foreground} mode={mode} config={effectiveConfig} isPreview={false} />
    );

  return (
    <OverlayPresence isOpen={!isHidden} contentKey="projector-fg" anchor="none" className="absolute inset-0 z-30">
      {body}
    </OverlayPresence>
  );
}

function resolveStageVisibility(props: ProjectorStageLayersProps) {
  const isPptxTextFallback = props.mode === 'PPTX' && !props.foreground.imageUrl;
  const isFullscreenVideo = props.mode === 'MEDIA' && props.effectiveBackground.type === 'video';
  const showBackground =
    isFullscreenVideo || (!props.clearBg && (props.mode !== 'PPTX' || (props.clearText && isPptxTextFallback)));
  const showLegibilityScrim =
    showBackground &&
    !props.clearBg &&
    !props.clearText &&
    props.mode !== 'MEDIA' &&
    props.mode !== 'EMPTY' &&
    props.effectiveBackground.type !== 'color' &&
    props.foreground.content.length > 0;
  return {
    showBackground,
    showLegibilityScrim,
    visuallyHidden: isFullscreenVideo && (props.clearBg || Boolean(props.overlayPaused)),
  };
}

/**
 * Empilha fundo em loop, scrim radial de leitura, foreground direto e lower-third ativo.
 *
 * @param props - Estado e configurações das camadas de palco.
 * @returns Fragmento React com todas as camadas do telão.
 */
export function ProjectorStageLayers(props: ProjectorStageLayersProps) {
  const { showBackground, showLegibilityScrim, visuallyHidden } = resolveStageVisibility(props);

  return (
    <>
      {showBackground ? (
        <BackgroundVideoLoop
          background={props.effectiveBackground}
          crossfadeDurationMs={props.effectiveConfig.videoCrossfadeDurationMs}
          isPreview={props.isPreview}
          isFullscreenMedia={props.mode === 'MEDIA'}
          useBlurFill={props.mode === 'MEDIA' || props.mode === 'EMPTY'}
          projectedAt={props.projectedAt}
          overlayPaused={props.overlayPaused}
          disableMediaTelemetry={props.disableMediaTelemetry}
          visuallyHidden={visuallyHidden}
        />
      ) : (
        <Surface tone="scrim" className="absolute inset-0" />
      )}
      {showLegibilityScrim && (
        <div
          aria-hidden="true"
          data-testid="projector-legibility-scrim"
          className="projector-legibility-scrim pointer-events-none absolute inset-0 z-20"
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
