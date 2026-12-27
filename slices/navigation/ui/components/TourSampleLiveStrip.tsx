/**
 * @module slices/navigation/ui/components/TourSampleLiveStrip
 * @description Prévia local fiel da faixa inferior ao vivo com slides de boas-vindas e fundo padrão durante o tour.
 */

import type { ActionCommand, ScreenState, SlideItem } from '@cordis/core';
import { useSignal } from '@preact/signals-react';
import { Surface } from '@ui/components/ui/surface';
import {
  mergeProjectorWithTheme,
  resolveEffectiveProjectionBackground,
  type GlobalThemeConfig,
  type ProjectorDisplayConfig,
} from '../../contracts/projector-contracts';
import {
  DEFAULT_LIVE_STRIP_ZOOM_INDEX,
  LIVE_STRIP_ZOOM_WIDTHS,
  hasCoverFirstSlide,
  resolveLiveSlideBadgeLabel,
} from '../hooks/live-slide-strip-helpers';
import { LiveSlideStripHeader } from './LiveSlideStripHeader';
import { LiveSlideThumbCard } from './LiveSlideThumbCard';

const TOUR_DEMO_SONG_TITLE = 'Guia Rápido · Cordis';

const TOUR_DEMO_SLIDES: SlideItem[] = [
  {
    reference: 'CAPA',
    content: ['Bem-vindo ao Cordis', 'Guia rápido de projeção'],
  },
  {
    reference: '1',
    content: ['Duplo clique para projetar', 'Em qualquer música, versículo ou mídia'],
  },
  {
    reference: '2',
    content: ['Borda verde = No ar', 'Tudo em verde está ativo agora no telão'],
  },
  {
    reference: '3',
    content: ['Use F1 a F4 a qualquer hora', 'Blackout · Ocultar · Papel · Congelar'],
  },
  {
    reference: '4',
    content: ['Clique ou use PgDn / PgUp', 'Para navegar entre os slides ao vivo'],
  },
];

interface TourSampleLiveStripProps {
  state: ScreenState;
  projectorConfig: ProjectorDisplayConfig;
  globalTheme: GlobalThemeConfig | null;
  dispatch: (command: ActionCommand) => void;
}

/**
 * Renderiza a faixa inferior com slides nativos de boas-vindas usando o fundo padrão
 * do Tema Global em estado puramente local (zero envio ao projetor).
 *
 * @param props - Estado atual, tema global, configuração do projetor e dispatch dos controles F1–F4.
 * @returns Faixa inferior de demonstração fiel ao modo ao vivo.
 */
export function TourSampleLiveStrip({ state, projectorConfig, globalTheme, dispatch }: TourSampleLiveStripProps) {
  const slideIndexSignal = useSignal(0);
  const zoomIndexSignal = useSignal(DEFAULT_LIVE_STRIP_ZOOM_INDEX);

  const effectiveConfig = mergeProjectorWithTheme(projectorConfig, globalTheme);
  const effectiveBackground = resolveEffectiveProjectionBackground(state.background, 'SONG', globalTheme);
  const hasCoverFirst = hasCoverFirstSlide(TOUR_DEMO_SLIDES);
  const totalSlides = TOUR_DEMO_SLIDES.length;
  const activeIndex = slideIndexSignal.value;
  const cardWidthPx = LIVE_STRIP_ZOOM_WIDTHS[zoomIndexSignal.value] ?? LIVE_STRIP_ZOOM_WIDTHS[1];

  return (
    <Surface
      as="footer"
      tone="glass-canvas"
      glass="xl"
      border="top"
      data-testid="live-slide-strip"
      data-tour="live-slide-strip"
      data-mode="tour-demo"
      className="flex shrink-0 flex-col select-none"
    >
      <LiveSlideStripHeader
        state={{
          title: TOUR_DEMO_SONG_TITLE,
          slideIndex: activeIndex,
          totalSlides,
          isMinimized: false,
          canZoomIn: zoomIndexSignal.value < LIVE_STRIP_ZOOM_WIDTHS.length - 1,
          canZoomOut: zoomIndexSignal.value > 0,
          outputControl: state.outputControl,
        }}
        actions={{
          onZoomIn: () => {
            zoomIndexSignal.value = Math.min(LIVE_STRIP_ZOOM_WIDTHS.length - 1, zoomIndexSignal.value + 1);
          },
          onZoomOut: () => {
            zoomIndexSignal.value = Math.max(0, zoomIndexSignal.value - 1);
          },
          onPrev: () => {
            slideIndexSignal.value = Math.max(0, activeIndex - 1);
          },
          onNext: () => {
            slideIndexSignal.value = Math.min(totalSlides - 1, activeIndex + 1);
          },
          onClearScreen: () => {
            slideIndexSignal.value = 0;
          },
          onToggleMinimized: () => undefined,
          onToggleOutputControl: target => dispatch({ type: 'TOGGLE_OUTPUT_CONTROL', target }),
        }}
      />

      <div className="flex min-w-0 flex-1 items-center gap-4 overflow-x-auto scroll-px-7 px-7 pt-6 pb-4">
        {TOUR_DEMO_SLIDES.map((slide, slideIdx) => (
          <LiveSlideThumbCard
            key={`tour-demo-${slideIdx}`}
            slide={slide}
            slideIndex={slideIdx}
            mode="SONG"
            title="Guia Rápido"
            label={resolveLiveSlideBadgeLabel(slide, slideIdx, hasCoverFirst)}
            isActive={activeIndex === slideIdx}
            cardWidthPx={cardWidthPx}
            background={effectiveBackground}
            config={effectiveConfig}
            onSelect={index => {
              slideIndexSignal.value = index;
            }}
          />
        ))}
      </div>
    </Surface>
  );
}
