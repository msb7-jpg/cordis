/**
 * @module slices/remote/ui/components/SlideHoldLightbox
 * @description Lightbox em tela cheia acionado ao pressionar e segurar um slide no controle remoto móvel,
 * reutilizando sempre o `ProjectorScreen` real para paridade tipográfica 1:1 sem deslocamento de texto.
 */

import type { BackgroundLayer, ScreenState } from '@cordis/core';
import type { GlobalThemeConfig, ProjectorDisplayConfig } from '@slices/navigation/contracts/projector-contracts';
import { ProjectorScreen } from '@slices/navigation/ui/components/projector/ProjectorScreen';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { Lightbox } from '@ui/components/ui/lightbox';
import type { HeldSlideTarget } from '../../hooks/useSlideHoldPreview';

/** Propriedades do lightbox de pré-visualização ao segurar um slide. */
interface SlideHoldLightboxProps {
  target: HeldSlideTarget | null;
  state: ScreenState;
  stageState?: LiveStageState;
  projectorConfig: ProjectorDisplayConfig;
  globalTheme?: GlobalThemeConfig;
  background: BackgroundLayer;
  onClose: () => void;
}

function buildLightboxPreviewState(
  target: HeldSlideTarget,
  state: ScreenState,
  background: BackgroundLayer,
): ScreenState {
  if (target.isActive) return state;
  const safeBackground: BackgroundLayer =
    background.type === 'video' ? { ...background, type: 'color', source: '#0F172A' } : background;
  return {
    ...state,
    background: safeBackground,
    outputControl: {
      ...state.outputControl,
      blackout: false,
      clearText: false,
      showWallpaper: false,
      freeze: false,
    },
    foreground: {
      ...state.foreground,
      content: target.slide.content,
      secondaryContent: target.slide.secondaryContent,
      reference: target.slide.reference,
      secondaryReference: target.slide.secondaryReference,
      imageUrl: target.slide.imageUrl,
      slideIndex: target.index,
    },
  };
}

/**
 * Renderiza o slide segurado maximizado reutilizando `ProjectorScreen` tanto para slides ativos quanto adjacentes.
 *
 * @param props - Slide alvo, estado de projeção atual e callback de fechamento.
 * @returns Lightbox animado enquanto o usuário segura o slide.
 */
export function SlideHoldLightbox({
  target,
  state,
  stageState,
  projectorConfig,
  globalTheme,
  background,
  onClose,
}: SlideHoldLightboxProps) {
  const slide = target?.slide ?? null;
  const label = target ? `Slide ${target.index + 1}` : undefined;
  const previewState = target ? buildLightboxPreviewState(target, state, background) : null;

  return (
    <Lightbox
      isOpen={target !== null}
      onClose={onClose}
      originSelector={target?.originSelector}
      aspectRatio={16 / 9}
      size="full"
      title={label}
      closeLabel="Fechar prévia do slide"
      testId="remote-slide-hold-lightbox"
    >
      {slide?.imageUrl ? (
        <img
          src={slide.imageUrl}
          alt={`Prévia ampliada do slide ${target ? target.index + 1 : ''}`}
          className="h-full w-full bg-scrim object-contain"
        />
      ) : previewState ? (
        <ProjectorScreen
          state={previewState}
          stageState={target?.isActive ? stageState : null}
          config={projectorConfig}
          globalTheme={globalTheme}
          isPreview={true}
        />
      ) : null}
    </Lightbox>
  );
}
