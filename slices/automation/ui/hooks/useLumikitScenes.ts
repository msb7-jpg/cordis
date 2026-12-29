/**
 * @module slices/automation/ui/hooks/useLumikitScenes
 * @description Hook para carregar e recarregar as 16 cenas (nome, cor, ícone RLE) e blackout de uma página do Lumikit SHOW.
 */

import { useCallback, useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import type { LumikitScene } from '../../contracts/automation-contracts';
import { automationService } from '../services/automation-service';

/**
 * Consulta o daemon pelas cenas, ícones e estado de blackout da página informada.
 *
 * @param page - Índice base-0 da página no Lumikit SHOW.
 * @returns Cenas normalizadas, estado de blackout, loading, erro e função de recarga.
 */
export function useLumikitScenes(page: number) {
  const scenes = useSignal<LumikitScene[]>([]);
  const blackout = useSignal<boolean | null>(null);
  const isLoading = useSignal(false);
  const errorMessage = useSignal<string | null>(null);
  const reloadToken = useSignal(0);

  useEffect(() => {
    const controller = new AbortController();
    isLoading.value = true;
    errorMessage.value = null;
    void automationService
      .listLumikitScenes(page, controller.signal)
      .then(payload => {
        scenes.value = payload.scenes;
        blackout.value = payload.blackout ?? null;
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        scenes.value = [];
        blackout.value = null;
        errorMessage.value = error instanceof Error ? error.message : 'Falha ao consultar cenas do Lumikit.';
      })
      .finally(() => {
        if (!controller.signal.aborted) isLoading.value = false;
      });
    return () => controller.abort();
  }, [page, reloadToken.value, scenes, blackout, isLoading, errorMessage]);

  const reload = useCallback(() => {
    reloadToken.value += 1;
  }, [reloadToken]);

  return {
    scenes: scenes.value,
    blackout: blackout.value,
    isLoading: isLoading.value,
    errorMessage: errorMessage.value,
    reload,
  };
}
