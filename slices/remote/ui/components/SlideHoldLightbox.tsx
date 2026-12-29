/**
 * @module slices/remote/ui/components/SlideHoldLightbox
 * @description Lightbox em tela cheia acionado ao pressionar e segurar um slide no controle remoto móvel,
 * reutilizando a animação FLIP spring GPU-composited de `@ui/components/ui/lightbox`.
 */

import type { BackgroundLayer, ScreenState } from '@cordis/core';
import type { GlobalThemeConfig, ProjectorDisplayConfig } from '@slices/navigation/contracts/projector-contracts';
import { sanitizeSlideLines } from '@slices/navigation/contracts/text-sanitizer';
import { ProjectorScreen } from '@slices/navigation/ui/components/ProjectorScreen';
import type { LiveStageState } from '@slices/stage/contracts/stage-contracts';
import { Lightbox } from '@ui/components/ui/lightbox';
import { Surface } from '@ui/components/ui/surface';
import type { HeldSlideTarget } from '../hooks/useSlideHoldPreview';

/** Propriedades do lightbox de pré-visualização ao segurar um slide. */
export interface SlideHoldLightboxProps {
  target: HeldSlideTarget | null;
  state: ScreenState;
  stageState?: LiveStageState;
  projectorConfig: ProjectorDisplayConfig;
  globalTheme?: GlobalThemeConfig;
  background: BackgroundLayer;
  onClose: () => void;
}

/**
 * Renderiza o slide segurado maximizado com a mesma transição FLIP spring do modal de imagens do operador.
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
  const cleanLines = slide ? sanitizeSlideLines(slide.content) : [];
  const label = target ? `Slide ${target.index + 1}` : undefined;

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
      {target && target.isActive ? (
        <ProjectorScreen
          state={state}
          stageState={stageState}
          config={projectorConfig}
          globalTheme={globalTheme}
          isPreview={true}
        />
      ) : slide?.imageUrl ? (
        <img
          src={slide.imageUrl}
          alt={`Prévia ampliada do slide ${target ? target.index + 1 : ''}`}
          className="h-full w-full bg-scrim object-contain"
        />
      ) : (
        <Surface
          tone="canvas"
          padding="md"
          className="relative flex h-full w-full flex-col items-center justify-center"
        >
          {background.type === 'image' && (
            <img src={background.source} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />
          )}
          <div className="relative z-10 flex max-w-full flex-col items-center justify-center text-center">
            <p className="whitespace-pre-line text-xl font-semibold leading-relaxed text-foreground-strong drop-shadow-md">
              {cleanLines.join('\n')}
            </p>
            {slide?.reference && (
              <span className="mt-3 font-mono text-xs uppercase tracking-wider text-foreground-soft drop-shadow">
                {slide.reference}
              </span>
            )}
          </div>
        </Surface>
      )}
    </Lightbox>
  );
}
