/**
 * @module slices/navigation/ui/hooks/useFrozenState
 * @description Congela o snapshot de `ScreenState` enquanto `outputControl.freeze` está ativo, preservando flags imediatas como `blackout`.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import type { ScreenState } from '@cordis/core';

/**
 * Retorna o último `ScreenState` não congelado enquanto o freeze estiver ativo.
 *
 * @param state - Estado atual da projeção na FSM.
 * @returns Estado efetivo para exibição visual (glow/preview).
 */
export function useFrozenState(state: ScreenState): ScreenState {
  const frozenRef = useSignal<ScreenState>(state);

  useEffect(() => {
    if (!state.outputControl.freeze) {
      frozenRef.value = state;
    }
  }, [state, frozenRef]);

  return state.outputControl.freeze ? frozenRef.value : state;
}
