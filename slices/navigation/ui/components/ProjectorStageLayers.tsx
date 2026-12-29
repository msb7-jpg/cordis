/**
 * @module slices/navigation/ui/components/ProjectorStageLayers
 * @description Camadas visuais de fundo, scrim de legibilidade, texto animado e lower-third do telão HDMI.
 */

import type { ScreenState } from '@cordis/core';
import type { LiveStageState, LowerThirdAlert } from '@slices/stage/contracts/stage-contracts';
import { LowerThirdOverlay } from '@slices/stage/ui/components/LowerThirdOverlay';
import { OverlayPresence } from '@ui/components/ui/motion/presence-primitives';
import { SlideTransitionStage } from '@ui/components/ui/motion/slide-transition-stage';
import { Surface } from '@ui/components/ui/surface';
import type { ProjectorDisplayConfig } from '../../contracts/projector-contracts';
import { useSlideTransitionMeta } from '../hooks/useSlideTransitionMeta';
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
  const itemKey = `${mode}:${foreground.title ?? ''}:${foreground.reference ?? ''}`;
  const layerKey = `${mode}:${foreground.slideIndex}:${foreground.reference ?? ''}:${foreground.imageUrl ?? ''}:${foreground.content.join('|')}`;
  const disableProjectorTransitions =
    typeof document !== 'undefined' &&
    document.documentElement.dataset.disableProjectorTransitions === ('true' as const);
  const transitionMeta = useSlideTransitionMeta(mode, itemKey, foreground.slideIndex, effectiveConfig);
  const body =
    mode === 'COUNTDOWN' ? (
      <CountdownOverlayDisplay timer={stageState?.timer} foreground={foreground} config={effectiveConfig} />
    ) : (
      <ForegroundTextDisplay foreground={foreground} mode={mode} config={effectiveConfig} isPreview={false} />
    );

  return (
    <OverlayPresence isOpen={!isHidden} contentKey="projector-fg" anchor="none" className="absolute inset-0 z-30">
      <SlideTransitionStage
        contentKey={layerKey}
        preset={transitionMeta.preset}
        durationMs={transitionMeta.durationMs}
        direction={transitionMeta.direction}
        disabled={disableProjectorTransitions}
        className="h-full w-full"
      >
        {body}
      </SlideTransitionStage>
    </OverlayPresence>
  );
}

/**
 * Empilha fundo em loop, scrim radial de leitura, foreground com transições e lower-third ativo.
 *
 * @param props - Estado e configurações das camadas de palco.
 * @returns Fragmento React com todas as camadas do telão.
 */
export function ProjectorStageLayers(props: ProjectorStageLayersProps) {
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
