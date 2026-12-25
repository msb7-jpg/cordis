/**
 * @module ui/core/hooks/useOperatorToastBridge
 * @description Conecta eventos `OPERATOR_TOAST` recebidos via WebSocket ao host global do Sonner.
 */

import { useEffect } from 'react';
import { toast } from '@ui/components/ui/sonner';
import { wsStore } from '../sync/ws-client';

/**
 * Inscreve a interface do operador nos eventos `OPERATOR_TOAST` emitidos pelo daemon.
 *
 * @param enabled - Ativa a escuta apenas na rota principal do console do operador.
 */
export function useOperatorToastBridge(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    return wsStore.subscribeOperatorToast(payload => {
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
  }, [enabled]);
}
