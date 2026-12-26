/**
 * @module ui/core/hooks/useAsyncAction
 * @description Hook de execução idempotente que bloqueia cliques duplos síncronos enquanto uma ação assíncrona está em voo.
 */

import { useRef } from 'react';
import { useSignal } from '@preact/signals-react';

/**
 * Garante execução única por vez (idempotência de clique) com estado reativo `isPending`.
 *
 * @returns Objeto contendo `isPending` e `run`, que ignora chamadas concorrentes enquanto a anterior não finalizar.
 */
export function useAsyncAction() {
  const inFlightRef = useRef(false);
  const isPending = useSignal(false);

  const run = async <T>(action: () => Promise<T>): Promise<T | undefined> => {
    if (inFlightRef.current) return undefined;
    inFlightRef.current = true;
    isPending.value = true;
    try {
      return await action();
    } finally {
      inFlightRef.current = false;
      isPending.value = false;
    }
  };

  return {
    isPending: isPending.value,
    run,
  };
}
