/**
 * @module slices/remote/ui/__tests__/remote-liturgy.test
 * @description Testes da projeção remota do roteiro (COUNTDOWN, TEXT multi-slide e estado ao vivo).
 */

import { afterEach, describe, expect, it, spyOn } from 'bun:test';
import { INITIAL_SCREEN_STATE, type ActionCommand } from '@cordis/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionProvider, setSkipAnimations } from '@ui/components/ui/motion/MotionProvider';
import { renderInHappyDom, withHappyDomGlobals } from '@ui/core/testing/happy-dom-harness';
import type { LiturgyFile } from '@slices/liturgy/contracts/liturgy-schema';
import { INITIAL_LIVE_STAGE_STATE } from '@slices/stage/contracts/stage-contracts';
import { stageService } from '@slices/stage/ui/services/stage-service';
import {
  canProjectRemoteLiturgyItem,
  pauseCountdown,
  projectCountdownItem,
  projectRemoteLiturgyItem,
  resumeCountdownItem,
} from '../utils/remote-liturgy-projector';

describe('remote-liturgy-projector', () => {
  afterEach(() => {
    setSkipAnimations(false);
  });

  it('habilita projeção remota para COUNTDOWN, SONG, BIBLE, PPTX e TEXT', () => {
    expect(
      canProjectRemoteLiturgyItem({
        id: 'timer-1',
        type: 'COUNTDOWN',
        title: 'Contagem Regressiva (5 min)',
        targetDurationSeconds: 300,
      }),
    ).toBe(true);
    expect(
      canProjectRemoteLiturgyItem({
        id: 'media-1',
        type: 'MEDIA',
        title: 'Imagem',
        mediaSrc: '/media/x.png',
        mediaType: 'IMAGE',
      }),
    ).toBe(false);
  });

  it('inicia, retoma e pausa COUNTDOWN via stageService.controlTimer', async () => {
    const controlSpy = spyOn(stageService, 'controlTimer').mockResolvedValue(INITIAL_LIVE_STAGE_STATE.timer);
    const item = {
      id: 'timer-1',
      type: 'COUNTDOWN' as const,
      title: 'Contagem Regressiva (5 min)',
      targetDurationSeconds: 300,
    };

    await projectCountdownItem(item);
    expect(controlSpy).toHaveBeenLastCalledWith({
      action: 'start',
      mode: 'DURATION',
      durationSeconds: 300,
      label: 'Contagem Regressiva (5 min)',
      textBefore: 'Início em',
      projectOnScreen: true,
    });

    await pauseCountdown();
    expect(controlSpy).toHaveBeenLastCalledWith({ action: 'pause' });

    await resumeCountdownItem(item);
    expect(controlSpy).toHaveBeenLastCalledWith({
      action: 'start',
      mode: 'DURATION',
      label: 'Contagem Regressiva (5 min)',
      textBefore: 'Início em',
      projectOnScreen: true,
    });

    controlSpy.mockRestore();
  });

  it('divide notas TEXT com linhas em branco em múltiplos slides', async () => {
    const dispatched: ActionCommand[] = [];
    const projected = await projectRemoteLiturgyItem(
      {
        id: 'note-1',
        type: 'TEXT',
        title: 'Avisos',
        content: ['Slide 1 linha A', '', 'Slide 2 linha A'],
        category: 'ANNOUNCEMENT',
      },
      cmd => dispatched.push(cmd),
    );
    expect(projected).toBe(true);
    expect(dispatched).toHaveLength(1);
    const command = dispatched[0];
    expect(command?.type).toBe('PRESENT_ITEM');
    if (command?.type === 'PRESENT_ITEM') {
      expect(command.mode).toBe('TEXT');
      expect(command.foreground.totalSlides).toBe(2);
      expect(command.foreground.slides?.length).toBe(2);
    }
  });

  it('renderiza LiveIndicator e botões icon-only de cronômetro na aba Culto móvel', async () => {
    setSkipAnimations(true);
    const { OperatorRemoteLiturgyTab } = await withHappyDomGlobals(
      () => import('../components/operator/OperatorRemoteLiturgyTab'),
    );
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const liturgy: LiturgyFile = {
      id: 'culto-1',
      title: 'Culto Domingo',
      date: '2026-12-28',
      hooksEnabled: true,
      items: [
        { id: 'bible-1', type: 'BIBLE', title: 'Leitura: João 3:1-27', reference: 'João 3:1-27', version: 'ACF' },
        { id: 'timer-1', type: 'COUNTDOWN', title: 'Contagem Regressiva (5 min)', targetDurationSeconds: 300 },
      ],
    };
    const state = {
      ...INITIAL_SCREEN_STATE,
      mode: 'COUNTDOWN' as const,
      activeItemId: 'stage_countdown',
      foreground: { ...INITIAL_SCREEN_STATE.foreground, title: 'Contagem Regressiva (5 min)' },
    };
    const stageState = {
      ...INITIAL_LIVE_STAGE_STATE,
      timer: {
        ...INITIAL_LIVE_STAGE_STATE.timer,
        label: 'Contagem Regressiva (5 min)',
        isRunning: true,
        startedAt: Date.now(),
      },
    };

    await renderInHappyDom(
      <QueryClientProvider client={queryClient}>
        <MotionProvider>
          <OperatorRemoteLiturgyTab
            liturgy={liturgy}
            state={state}
            stageState={stageState}
            dispatch={() => undefined}
          />
        </MotionProvider>
      </QueryClientProvider>,
      ({ container }) => {
        expect(container.querySelector('[data-testid="live-indicator"]')).not.toBeNull();
        expect(container.querySelector('[aria-label="Pausar Contagem Regressiva (5 min)"]')).not.toBeNull();
        expect(container.querySelector('[aria-label="Reiniciar Contagem Regressiva (5 min)"]')).not.toBeNull();
        expect(container.textContent).not.toContain('projete pela cabine');
      },
    );
  });
});
