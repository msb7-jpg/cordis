/**
 * @module ui/core/hooks/useOperatorToastBridge
 * @description Conecta eventos `OPERATOR_TOAST` recebidos via WebSocket ao host global do Sonner.
 */

import { useEffect } from 'react';
import { liturgyKeys } from '@slices/liturgy/ui/queries/liturgy-query-keys';
import { pptxQueryKeys } from '@slices/pptx/ui/queries/pptx-queries';
import { toast } from '@ui/components/ui/sonner';
import { queryClient } from '../query/query-client';
import { wsStore } from '../sync/ws-client';

/**
 * Inscreve a interface do operador nos eventos `OPERATOR_TOAST` e invalida caches de configuração
 * quando `settings.json` muda externamente (ex.: CLI ou outra janela).
 *
 * @param enabled - Ativa a escuta apenas na rota principal do console do operador.
 */
export function useOperatorToastBridge(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    const unsubscribeToast = wsStore.subscribeOperatorToast(payload => {
      const options = payload.description ? { description: payload.description } : undefined;
      switch (payload.variant) {
        case 'success':
          toast.success(payload.title, options);
          break;
        case 'error':
          toast.error(payload.title, options);
          break;
        case 'warning':
          toast.warning(payload.title, options);
          break;
        default:
          toast.info(payload.title, options);
          break;
      }
    });
    const unsubscribeSettings = wsStore.subscribeGlobalTheme(() => {
      void queryClient.invalidateQueries({ queryKey: ['settings'] });
      void queryClient.invalidateQueries({ queryKey: ['cli'] });
    });
    const unsubscribeLiturgy = wsStore.subscribeLiturgyUpdated(liturgy => {
      queryClient.setQueryData(liturgyKeys.current(), liturgy);
    });
    const unsubscribePptxProgress = wsStore.subscribePptxRenderProgress(progress => {
      if (progress.status === 'completed' || progress.status === 'failed') {
        void queryClient.invalidateQueries({ queryKey: pptxQueryKeys.all });
      }
    });
    return () => {
      unsubscribeToast();
      unsubscribeSettings();
      unsubscribeLiturgy();
      unsubscribePptxProgress();
    };
  }, [enabled]);
}
