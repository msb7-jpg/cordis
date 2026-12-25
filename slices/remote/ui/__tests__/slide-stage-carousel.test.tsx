/**
 * @module slices/remote/ui/__tests__/slide-stage-carousel.test
 * @description Testes unitários do carrossel 16:9 com peek dos slides adjacentes dos controles remotos.
 */

import { describe, expect, it } from 'bun:test';
import { renderToString } from 'react-dom/server';
import { INITIAL_SCREEN_STATE, type ScreenState } from '@cordis/core';
import { INITIAL_LIVE_STAGE_STATE } from '@slices/stage/contracts/stage-contracts';
import { SlideStageCarousel } from '../components/SlideStageCarousel';
import { OperatorRemoteView } from '../components/OperatorRemoteView';
import { PreacherRemoteView } from '../components/PreacherRemoteView';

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

describe('Mobile remote views (Phase 4)', () => {
  it('PreacherRemoteView oculta cronômetro parado e não duplica RemoteSlideStrip', () => {
    const html = renderToString(
      <PreacherRemoteView
        state={{
          ...INITIAL_SCREEN_STATE,
          mode: 'SONG',
          activeItemId: 'song-1',
          foreground: {
            title: 'Bondade de Deus',
            content: ['Segundo slide ativo'],
            slideIndex: 1,
            totalSlides: 2,
            slides: [{ content: ['Primeiro'] }, { content: ['Segundo slide ativo'] }],
          },
        }}
        stageState={INITIAL_LIVE_STAGE_STATE}
        dispatch={() => {}}
      />,
    );

    expect(html).not.toContain('30:00');
    expect(html).not.toContain('Preview do Telão');
  });

  it('PreacherRemoteView exibe cronômetro em formato ghost quando em andamento', () => {
    const html = renderToString(
      <PreacherRemoteView
        state={INITIAL_SCREEN_STATE}
        stageState={{
          ...INITIAL_LIVE_STAGE_STATE,
          timer: {
            ...INITIAL_LIVE_STAGE_STATE.timer,
            isRunning: true,
            startedAt: Date.now(),
            endTime: Date.now() + 60_000,
          },
        }}
        dispatch={() => {}}
      />,
    );

    expect(html).toContain('bg-transparent');
  });

  it('OperatorRemoteView mantém ícones de navegação com shrink-0 e controles de saída no rodapé', () => {
    const html = renderToString(<OperatorRemoteView state={INITIAL_SCREEN_STATE} dispatch={() => {}} />);

    expect(html).toContain('Blackout');
    expect(html).toContain('Ocultar letra');
    expect(html).toContain('Congelar');
    expect(html).toContain('Alertas');
    expect(html).toContain('shrink-0');
  });
});
