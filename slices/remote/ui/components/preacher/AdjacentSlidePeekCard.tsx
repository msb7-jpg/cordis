/**
 * @module slices/remote/ui/components/AdjacentSlidePeekCard
 * @description Card 16:9 de prévia lateral (peek) reutilizando `ProjectorScreen` real com fallback seguro para vídeo.
 */

import type { BackgroundLayer, ScreenState, SlideItem } from '@cordis/core';
import type { GlobalThemeConfig, ProjectorDisplayConfig } from '@slices/navigation/contracts/projector-contracts';
import { FrostBorderOverlay } from '@slices/navigation/ui/components/projector/FrostBorderOverlay';
import { ProjectorScreen } from '@slices/navigation/ui/components/projector/ProjectorScreen';
import { Card } from '@ui/components/ui/card';
import { Surface } from '@ui/components/ui/surface';

/** Propriedades do card de prévia lateral no carrossel remoto. */
interface AdjacentSlidePeekCardProps {
  slide: SlideItem;
  slideIndex: number;
  state: ScreenState;
  projectorConfig: ProjectorDisplayConfig;
  globalTheme?: GlobalThemeConfig;
  background: BackgroundLayer;
  isFrozen?: boolean;
  onSelect: () => void;
}

function buildPeekScreenState(
  state: ScreenState,
  slide: SlideItem,
  slideIndex: number,
  background: BackgroundLayer,
): ScreenState {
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
      content: slide.content,
      secondaryContent: slide.secondaryContent,
      reference: slide.reference,
      secondaryReference: slide.secondaryReference,
      imageUrl: slide.imageUrl,
      slideIndex,
    },
  };
}

/**
 * Renderiza miniatura 16:9 fiel do slide adjacente usando o mesmo `ProjectorScreen` do slide ativo e do Desktop.
 */
export function AdjacentSlidePeekCard({
  slide,
  slideIndex,
  state,
  projectorConfig,
  globalTheme,
  background,
  isFrozen = false,
  onSelect,
}: AdjacentSlidePeekCardProps) {
  const label = String(slideIndex + 1).padStart(2, '0');
  const peekState = buildPeekScreenState(state, slide, slideIndex, background);

  return (
    <Card
      variant="default"
      padding="none"
      interactive
      onClick={onSelect}
      aria-label={isFrozen ? `Ir para slide ${slideIndex + 1} (congelado)` : `Ir para slide ${slideIndex + 1}`}
      data-frozen={isFrozen ? 'true' : 'false'}
      className="relative aspect-video w-full overflow-hidden"
    >
      <Surface
        tone="canvas-subtle"
        textSize="2xs"
        mono
        weight="medium"
        radius="full"
        padding="px-xs"
        className="pointer-events-none absolute top-2 left-2 z-20 flex h-5 items-center"
      >
        <span className="tabular-nums">{label}</span>
      </Surface>

      <FrostBorderOverlay isFrozen={isFrozen} />

      {slide.imageUrl ? (
        <img
          src={slide.imageUrl}
          alt={`Prévia do slide ${slideIndex + 1}`}
          className="h-full w-full bg-scrim object-contain"
        />
      ) : (
        <ProjectorScreen
          state={peekState}
          stageState={null}
          config={projectorConfig}
          globalTheme={globalTheme}
          isPreview={true}
        />
      )}
    </Card>
  );
}
