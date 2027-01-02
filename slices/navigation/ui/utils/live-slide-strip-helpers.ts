/**
 * @module slices/navigation/ui/hooks/live-slide-strip-helpers
 * @description Funções puras de resolução de slides, rótulos e presets de zoom da faixa inferior ao vivo.
 */

import type { MasterMode, ScreenState, SlideItem } from '@cordis/core';

const SLIDE_STRIP_MODES: ReadonlySet<MasterMode> = new Set(['SONG', 'BIBLE', 'PPTX', 'TEXT']);

/**
 * Indica se o modo ativo é baseado em lâminas sequenciais e deve exibir a faixa inferior `LiveSlideStrip`.
 *
 * @param mode - Modo mestre atual da FSM.
 * @returns Verdadeiro apenas para `SONG`, `BIBLE`, `PPTX` e `TEXT`.
 */
export function shouldShowLiveSlideStrip(mode: MasterMode): boolean {
  return SLIDE_STRIP_MODES.has(mode);
}

/**
 * Larguras em pixels disponíveis para os cards 16:9 da faixa inferior de slides ao vivo.
 */
export const LIVE_STRIP_ZOOM_WIDTHS = [144, 184, 224, 264] as const;

/** Índice padrão de zoom na inicialização da faixa inferior. */
export const DEFAULT_LIVE_STRIP_ZOOM_INDEX = 1;

const SONG_COVER_REFERENCE = 'CAPA' as const;

/**
 * Indica se o primeiro slide da sequência é uma capa de música.
 *
 * @param slides - Vetor de slides da faixa ao vivo.
 * @returns Verdadeiro quando o slide 0 tem referência `'CAPA'`.
 */
export function hasCoverFirstSlide(slides: SlideItem[]): boolean {
  const firstRef = slides[0]?.reference;
  return firstRef === SONG_COVER_REFERENCE;
}

/**
 * Calcula o rótulo curto do card na faixa inferior (`CAPA`, `1`, `2`, ...).
 * Quando o primeiro slide é `CAPA`, as estrofes subsequentes começam em `1`.
 *
 * @param slide - Slide exibido na posição.
 * @param slideIndex - Índice base 0 do slide.
 * @param hasCoverFirst - Indica se o slide 0 representa uma capa de música.
 * @returns Rótulo curto para exibição abaixo do card.
 */
export function resolveLiveSlideBadgeLabel(slide: SlideItem, slideIndex: number, hasCoverFirst: boolean): string {
  if (slide.reference === SONG_COVER_REFERENCE) {
    return 'CAPA';
  }
  return hasCoverFirst ? String(slideIndex) : String(slideIndex + 1);
}

/**
 * Resolve a lista de slides exibida na faixa inferior a partir do estado ao vivo da FSM.
 *
 * @param state - Estado atual da tela de projeção.
 * @returns Vetor de `SlideItem` pronto para renderização das miniaturas 16:9.
 */
export function resolveStripLiveSlides(state: ScreenState): SlideItem[] {
  if (state.mode === 'EMPTY') {
    return [];
  }

  if (state.foreground.slides && state.foreground.slides.length > 0) {
    return state.foreground.slides;
  }

  if (state.mode === 'MEDIA') {
    return [
      {
        content: [state.foreground.title || 'Mídia em tela cheia'],
        imageUrl: state.background.type === 'image' ? state.background.source : undefined,
        reference: 'MEDIA',
      },
    ];
  }

  if (state.mode === 'COUNTDOWN') {
    return [
      {
        content: [state.foreground.title || 'Contagem Regressiva'],
        reference: 'COUNTDOWN',
      },
    ];
  }

  if (state.foreground.content.length > 0 || state.foreground.imageUrl) {
    return [
      {
        content: state.foreground.content,
        secondaryContent: state.foreground.secondaryContent,
        reference: state.foreground.reference,
        secondaryReference: state.foreground.secondaryReference,
        imageUrl: state.foreground.imageUrl,
      },
    ];
  }

  return [];
}

/**
 * Limita o índice de zoom ao intervalo válido de presets disponíveis.
 *
 * @param index - Índice candidato.
 * @returns Índice válido dentro de `LIVE_STRIP_ZOOM_WIDTHS`.
 */
export function clampLiveStripZoomIndex(index: number): number {
  return Math.max(0, Math.min(LIVE_STRIP_ZOOM_WIDTHS.length - 1, Math.round(index)));
}
