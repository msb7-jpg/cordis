/**
 * @module slices/navigation/ui/hooks/useFrozenSlideTracker
 * @description Rastreia qual slide/item foi efetivamente congelado quando `outputControl.freeze` é ativado, mantendo o índice estável mesmo ao navegar entre slides.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import type { ScreenState } from '@cordis/core';

/**
 * Snapshot do slide que estava em exibição no momento em que o congelamento foi ativado.
 */
interface FrozenSlideSnapshot {
  activeItemId: string | null;
  slideIndex: number;
}

/**
 * Resultado do rastreamento de slide congelado para faixas de miniaturas e carrosséis remotos.
 */
interface FrozenSlideTrackerState {
  isFreezeActive: boolean;
  frozenSlideIndex: number | null;
}

/**
 * Preserva o índice do slide congelado enquanto `outputControl.freeze` permanece ativo.
 *
 * @param state - Estado atual da projeção na FSM.
 * @returns Flag global de freeze e índice do slide congelado caso pertença ao item atual.
 */
export function useFrozenSlideTracker(state: ScreenState): FrozenSlideTrackerState {
  const snapshot = useSignal<FrozenSlideSnapshot | null>(
    state.outputControl.freeze ? { activeItemId: state.activeItemId, slideIndex: state.foreground.slideIndex } : null,
  );

  useEffect(() => {
    if (!state.outputControl.freeze) {
      snapshot.value = null;
      return;
    }
    if (snapshot.value === null) {
      snapshot.value = {
        activeItemId: state.activeItemId,
        slideIndex: state.foreground.slideIndex,
      };
    }
  }, [state.outputControl.freeze, state.activeItemId, state.foreground.slideIndex, snapshot]);

  const currentSnapshot = state.outputControl.freeze ? snapshot.value : null;
  const matchesCurrentItem = currentSnapshot !== null && currentSnapshot.activeItemId === state.activeItemId;

  return {
    isFreezeActive: state.outputControl.freeze,
    frozenSlideIndex: matchesCurrentItem ? currentSnapshot.slideIndex : null,
  };
}
