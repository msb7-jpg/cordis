/**
 * @module slices/remote/ui/__tests__/slide-stage-carousel.test
 * @description Testes interativos (`happy-dom`) do carrossel 16:9 e das views mobile de controle remoto.
 */

import { describe, expect, it, mock } from 'bun:test';
import { INITIAL_SCREEN_STATE, type ActionCommand, type ScreenState } from '@cordis/core';
import { INITIAL_LIVE_STAGE_STATE } from '@slices/stage/contracts/stage-contracts';
import { renderInHappyDom, withHappyDomGlobals } from '@ui/core/testing/happy-dom-harness';
import { SlideStageCarousel } from '../components/preacher/SlideStageCarousel';
import { PreacherRemoteView } from '../components/preacher/PreacherRemoteView';

describe('SlideStageCarousel', () => {
  it('renderiza carrossel com peek quando há múltiplos slides em projeção', async () => {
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

    await renderInHappyDom(<SlideStageCarousel state={state} dispatch={() => undefined} />, ({ container }) => {
      expect(container.querySelector('[data-testid="remote-slide-stage-carousel"]')).not.toBeNull();
      expect(container.textContent).toContain('Primeiro slide');
      expect(container.textContent).toContain('Terceiro slide próximo');
      expect(container.querySelector('[data-active="true"]')).not.toBeNull();
    });
  });

  it('renderiza preview único sem carrossel quando há apenas um slide', async () => {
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

    await renderInHappyDom(<SlideStageCarousel state={state} dispatch={() => undefined} />, ({ container }) => {
      expect(container.querySelector('[data-testid="remote-slide-stage-carousel"]')).toBeNull();
      expect(container.textContent).toContain('Slide único');
    });
  });
});

describe('Mobile remote views (Phase 4)', () => {
  it('PreacherRemoteView oculta cronômetro parado e não duplica RemoteSlideStrip', async () => {
    await renderInHappyDom(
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
        dispatch={() => undefined}
      />,
      ({ container }) => {
        expect(container.textContent).not.toContain('30:00');
        expect(container.textContent).not.toContain('Preview do Telão');
      },
    );
  });

  it('PreacherRemoteView exibe cronômetro em formato ghost quando em andamento', async () => {
    await renderInHappyDom(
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
        dispatch={() => undefined}
      />,
      ({ container }) => {
        expect(container.innerHTML).toContain('bg-transparent');
      },
    );
  });

  it('OperatorRemoteView despacha TOGGLE_OUTPUT_CONTROL ao clicar em Blackout, Ocultar letra e Congelar', async () => {
    const { OperatorRemoteView } = await withHappyDomGlobals(() => import('../components/operator/OperatorRemoteView'));
    const dispatch = mock((_command: ActionCommand) => undefined);

    await renderInHappyDom(
      <OperatorRemoteView state={INITIAL_SCREEN_STATE} dispatch={dispatch} />,
      ({ container, click }) => {
        const buttons = Array.from(container.querySelectorAll('button'));
        const blackoutBtn = buttons.find(button => button.textContent?.includes('Blackout'));
        const clearTextBtn = buttons.find(button => button.textContent?.includes('Ocultar'));
        const wallpaperBtn = buttons.find(button => button.textContent?.includes('Fundo'));
        const freezeBtn = buttons.find(button => button.textContent?.includes('Congelar'));
        expect(container.textContent).toContain('Alertas');
        expect(container.innerHTML).toContain('shrink-0');

        click(blackoutBtn!);
        click(clearTextBtn!);
        click(wallpaperBtn!);
        click(freezeBtn!);
        expect(dispatch).toHaveBeenNthCalledWith(1, { type: 'TOGGLE_OUTPUT_CONTROL', target: 'blackout' });
        expect(dispatch).toHaveBeenNthCalledWith(2, { type: 'TOGGLE_OUTPUT_CONTROL', target: 'clearText' });
        expect(dispatch).toHaveBeenNthCalledWith(3, { type: 'TOGGLE_OUTPUT_CONTROL', target: 'showWallpaper' });
        expect(dispatch).toHaveBeenNthCalledWith(4, { type: 'TOGGLE_OUTPUT_CONTROL', target: 'freeze' });
      },
    );
  });
});
