/**
 * @module cordis/daemon/fsm-lifecycle
 * @description Integração de eventos da FSM com histórico musical (RF-12) e gatilhos de automação DAG.
 */

import type { FsmEngine, ScreenState } from '@cordis/core';
import type { DagRunner } from '@slices/automation';
import type { SongHistoryRepository, SongRepository } from '@slices/songs';
import type { Logger } from 'pino';

interface FsmLifecycleDeps {
  fsm: FsmEngine;
  songRepo: SongRepository;
  songHistoryRepo: SongHistoryRepository;
  dagRunner: DagRunner;
  logger: Logger;
}

function recordSongPlayIfActive(
  nextState: ScreenState,
  songRepo: SongRepository,
  songHistoryRepo: SongHistoryRepository,
): void {
  if (nextState.mode !== 'SONG' || !nextState.activeItemId) {
    return;
  }

  const songDetails = songRepo.getById(nextState.activeItemId);
  songHistoryRepo.recordPlay(
    nextState.activeItemId,
    songDetails?.title || nextState.foreground.title || nextState.activeItemId,
    songDetails?.artist,
  );
}

function hasOutputControlChanged(nextState: ScreenState, previousState: ScreenState): boolean {
  return (
    nextState.outputControl.blackout !== previousState.outputControl.blackout ||
    nextState.outputControl.clearText !== previousState.outputControl.clearText ||
    nextState.outputControl.clearBg !== previousState.outputControl.clearBg ||
    nextState.outputControl.showWallpaper !== previousState.outputControl.showWallpaper ||
    nextState.outputControl.freeze !== previousState.outputControl.freeze
  );
}

function hasSlideChanged(nextState: ScreenState, previousState: ScreenState): boolean {
  return (
    nextState.foreground.slideIndex !== previousState.foreground.slideIndex ||
    nextState.foreground.content.join('\n') !== previousState.foreground.content.join('\n')
  );
}

function hasBackgroundChanged(nextState: ScreenState, previousState: ScreenState): boolean {
  return (
    nextState.background.type !== previousState.background.type ||
    nextState.background.source !== previousState.background.source
  );
}

function dispatchDagTrigger(
  dagRunner: DagRunner,
  logger: Logger,
  triggerType: 'ON_SLIDE_CHANGE' | 'ON_ITEM_SELECT' | 'ON_OUTPUT_CONTROL' | 'ON_BACKGROUND_CHANGE',
  nextState: ScreenState,
  previousState: ScreenState,
): void {
  dagRunner
    .executeTrigger(triggerType, {
      triggerType,
      state: nextState,
      previousState,
    })
    .catch(err => logger.error({ err }, `Erro assíncrono ao processar trigger ${triggerType}`));
}

/**
 * Conecta a máquina de estados ao registro de histórico musical e aos gatilhos reativos do DAG Runner.
 *
 * @param deps - Dependências necessárias para processar transições da FSM.
 */
export function bindFsmLifecycle(deps: FsmLifecycleDeps): void {
  const { fsm, songRepo, songHistoryRepo, dagRunner, logger } = deps;

  fsm.subscribe((nextState, previousState) => {
    recordSongPlayIfActive(nextState, songRepo, songHistoryRepo);

    if (hasSlideChanged(nextState, previousState)) {
      dispatchDagTrigger(dagRunner, logger, 'ON_SLIDE_CHANGE', nextState, previousState);
    }

    if (nextState.activeItemId !== previousState.activeItemId) {
      dispatchDagTrigger(dagRunner, logger, 'ON_ITEM_SELECT', nextState, previousState);
    }

    if (hasOutputControlChanged(nextState, previousState)) {
      dispatchDagTrigger(dagRunner, logger, 'ON_OUTPUT_CONTROL', nextState, previousState);
    }

    if (hasBackgroundChanged(nextState, previousState)) {
      dispatchDagTrigger(dagRunner, logger, 'ON_BACKGROUND_CHANGE', nextState, previousState);
    }
  });
}
