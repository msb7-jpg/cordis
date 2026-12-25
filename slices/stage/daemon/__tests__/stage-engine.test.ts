import { describe, expect, it } from 'bun:test';
import { calculateSecondsUntilTargetTime, formatCountdownTime, StageEngine } from '../stage-engine';
import { computeRemainingSeconds, normalizeTargetTime } from '../../contracts/stage-contracts';
import { handleStageRoutes } from '../routes/stage-router';
import { FsmEngine } from '../../../../packages/core/src/fsm/fsm-engine';
import type { ApiContext } from '../../../../apps/daemon/src/api/context';

describe('StageEngine & Countdown Utilities (RF-24, RF-25)', () => {
  it('formats countdown remaining seconds into MM:SS or HH:MM:SS including negative overflow', () => {
    expect(formatCountdownTime(0)).toBe('00:00');
    expect(formatCountdownTime(65)).toBe('01:05');
    expect(formatCountdownTime(3661)).toBe('01:01:01');
    expect(formatCountdownTime(-15)).toBe('-00:15');
  });

  it('queues, dismisses, and clears Lower Third alerts', () => {
    const snapshots: number[] = [];
    const engine = new StageEngine();
    engine.subscribe(state => {
      snapshots.push(state.alertQueue.length);
    });

    const first = engine.enqueueAlert({
      label: 'Recepção',
      message: 'Responsáveis pelo carro ABC-1234 comparecer ao estacionamento',
      durationSeconds: 10,
      position: 'bottom',
      style: 'classic',
    });

    const second = engine.enqueueAlert({
      label: 'Jovens',
      message: 'Culto de Jovens sábado às 19h30',
      durationSeconds: 15,
      position: 'top',
      style: 'urgent',
    });

    expect(engine.getState().activeAlert?.id).toBe(first.id);
    expect(engine.getState().alertQueue.length).toBe(1);

    // Dismiss active alert -> advances to second in queue
    engine.dismissActiveAlert();
    expect(engine.getState().activeAlert?.id).toBe(second.id);
    expect(engine.getState().alertQueue.length).toBe(0);

    // Clear all remaining
    engine.clearAllAlerts();
    expect(engine.getState().activeAlert).toBeNull();
    expect(engine.getState().alertQueue.length).toBe(0);
    expect(snapshots.length).toBeGreaterThan(0);
  });

  it('controls stage countdown timer in DURATION and TARGET_TIME modes', () => {
    const engine = new StageEngine();

    const started = engine.controlTimer({
      action: 'start',
      mode: 'DURATION',
      durationSeconds: 300,
      label: 'Início do Culto',
    });

    expect(started.isRunning).toBe(true);
    expect(started.durationSeconds).toBe(300);
    expect(started.endTime).toBeGreaterThan(Date.now());

    const paused = engine.controlTimer({ action: 'pause' });
    expect(paused.isRunning).toBe(false);
    expect(paused.pausedRemainingSeconds).toBeGreaterThan(0);

    const reset = engine.controlTimer({ action: 'reset', durationSeconds: 180 });
    expect(reset.isRunning).toBe(false);
    expect(reset.pausedRemainingSeconds).toBe(180);

    const refDate = new Date(2026, 10, 14, 19, 0, 0);
    expect(calculateSecondsUntilTargetTime('19:30', refDate)).toBe(1800);
    expect(calculateSecondsUntilTargetTime('7:30', new Date(2026, 10, 14, 7, 0, 0))).toBe(1800);
    expect(calculateSecondsUntilTargetTime('7:30', new Date(2026, 10, 14, 8, 0, 0))).toBe(84600);
  });

  it('normalizes H:mm and HH:mm target times and starts/resets TARGET_TIME mode cleanly', () => {
    expect(normalizeTargetTime('7:30')).toBe('07:30');
    expect(normalizeTargetTime('19:05')).toBe('19:05');
    expect(normalizeTargetTime('7:30:15')).toBe('07:30:15');
    expect(normalizeTargetTime('25:99')).toBeNull();

    const engine = new StageEngine();
    const targetStarted = engine.controlTimer({
      action: 'start',
      mode: 'TARGET_TIME',
      targetTime: '7:30',
      label: 'Início até 7:30',
    });

    expect(targetStarted.isRunning).toBe(true);
    expect(targetStarted.mode).toBe('TARGET_TIME');
    expect(targetStarted.targetTime).toBe('07:30');
    expect(targetStarted.durationSeconds).toBeGreaterThan(0);
    expect(targetStarted.endTime).toBeGreaterThan(Date.now());

    const targetReset = engine.controlTimer({
      action: 'reset',
      mode: 'TARGET_TIME',
      targetTime: '7:30',
    });
    expect(targetReset.isRunning).toBe(false);
    expect(targetReset.targetTime).toBe('07:30');
    expect(targetReset.pausedRemainingSeconds).toBe(targetReset.durationSeconds);
  });

  it('computes decrementing remaining seconds cleanly every second and into overtime', () => {
    const baseNow = 1_700_000_000_000;
    const timer = {
      isRunning: true,
      mode: 'DURATION' as const,
      label: 'Pregação',
      durationSeconds: 300,
      startedAt: baseNow,
      endTime: baseNow + 300_000,
      pausedRemainingSeconds: null,
      textBefore: 'Início em',
      textAfter: 'Bem-vindos',
      zeroFill: true,
    };

    expect(computeRemainingSeconds(timer, baseNow)).toBe(300);
    expect(computeRemainingSeconds(timer, baseNow + 1000)).toBe(299);
    expect(computeRemainingSeconds(timer, baseNow + 1250)).toBe(299);
    expect(computeRemainingSeconds(timer, baseNow + 299_000)).toBe(1);
    expect(computeRemainingSeconds(timer, baseNow + 300_000)).toBe(0);
    expect(computeRemainingSeconds(timer, baseNow + 301_000)).toBe(-1);
  });

  it('sets and clears private Pastor Stage messages and uppercase mode', () => {
    const engine = new StageEngine();

    const msg = engine.setPastorMessage('Encerrar em 5 minutos para Santa Ceia', 'urgent');

    expect(msg).not.toBeNull();
    expect(engine.getState().pastorMessage?.id).toBe(msg?.id);
    expect(engine.getState().pastorMessage?.level).toBe('urgent');

    engine.setUppercaseMode(true);
    expect(engine.getState().uppercaseMode).toBe(true);

    engine.setPastorMessage(null);
    expect(engine.getState().pastorMessage).toBeNull();
  });

  it('POST /api/stage/timer projects COUNTDOWN and clears projector on reset/pause', async () => {
    const stageEngine = new StageEngine();
    const fsm = new FsmEngine();
    const sessionNonce = 'test-stage-session';
    const fakeContext = { stageEngine, fsm, operatorSessionNonce: sessionNonce } as unknown as ApiContext;

    const startReq = new Request('http://localhost:4040/api/stage/timer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Cordis-Ui-Session': sessionNonce },
      body: JSON.stringify({
        action: 'start',
        mode: 'DURATION',
        durationSeconds: 120,
        label: 'Culto',
        projectOnScreen: true,
      }),
    });
    const startRes = await handleStageRoutes(startReq, new URL(startReq.url), fakeContext);
    expect(startRes?.status).toBe(200);
    expect(fsm.getState().mode).toBe('COUNTDOWN');
    expect(fsm.getState().activeItemId).toBe('stage_countdown');

    const resetReq = new Request('http://localhost:4040/api/stage/timer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Cordis-Ui-Session': sessionNonce },
      body: JSON.stringify({
        action: 'reset',
        projectOnScreen: true,
      }),
    });
    const resetRes = await handleStageRoutes(resetReq, new URL(resetReq.url), fakeContext);
    expect(resetRes?.status).toBe(200);
    expect(fsm.getState().mode).toBe('EMPTY');
    expect(fsm.getState().activeItemId).toBeNull();
  });
});
