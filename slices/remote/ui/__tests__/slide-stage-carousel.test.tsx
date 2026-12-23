/**
 * @module slices/remote/ui/__tests__/slide-stage-carousel.test
 * @description Testes unitários do carrossel 16:9 com peek dos slides adjacentes dos controles remotos.
 */

import { describe, expect, it } from 'bun:test';
import { renderToString } from 'react-dom/server';
import { INITIAL_SCREEN_STATE, type ScreenState } from '@cordis/core';
import { SlideStageCarousel } from '../components/SlideStageCarousel';

describe('SlideStageCarousel', () => {
  it('renderiza carrossel com peek quando há múltiplos slides em projeção', () => {
    const state: ScreenState = {
      ...INITIAL_SCREEN_STATE,
      mode: 'SONG',
      activeItemId: 'song-1',
      foreground: {
        title: 'Bondade de Deus',
        content: ['Segundo slide ativo'],
        slideIndex: 1,
        totalSlides: 3,
        slides: [
          { content: ['Primeiro slide'] },
          { content: ['Segundo slide ativo'] },
          { content: ['Terceiro slide próximo'] },
        ],
      },
    };

    const html = renderToString(<SlideStageCarousel state={state} dispatch={() => {}} />);

    expect(html).toContain('data-testid="remote-slide-stage-carousel"');
    expect(html).toContain('Primeiro slide');
    expect(html).toContain('Terceiro slide próximo');
    expect(html).toContain('data-active="true"');
  });

  it('renderiza preview único sem carrossel quando há apenas um slide', () => {
    const state: ScreenState = {
      ...INITIAL_SCREEN_STATE,
      mode: 'SONG',
      activeItemId: 'song-1',
      foreground: {
        title: 'Único',
        content: ['Slide único'],
        slideIndex: 0,
        totalSlides: 1,
        slides: [{ content: ['Slide único'] }],
      },
    };

    const html = renderToString(<SlideStageCarousel state={state} dispatch={() => {}} />);

    expect(html).not.toContain('data-testid="remote-slide-stage-carousel"');
    expect(html).toContain('Slide único');
  });
});
