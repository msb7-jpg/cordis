/**
 * @module slices/navigation/ui/hooks/useFrozenSlideTracker
 * @description Rastreia qual slide/item foi efetivamente congelado quando `outputControl.freeze` é ativado, mantendo o índice estável mesmo ao navegar entre slides.
 */

import type { ScreenState } from '@cordis/core';
import { useFrozenSnapshot } from '../store/frozen-snapshot-store';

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
  const snapshot = useFrozenSnapshot();
  const matchesCurrentItem =
    state.outputControl.freeze && snapshot !== null && snapshot.activeItemId === state.activeItemId;

  return {
    isFreezeActive: state.outputControl.freeze,
    frozenSlideIndex: matchesCurrentItem ? snapshot.slideIndex : null,
  };
}
