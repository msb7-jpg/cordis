/**
 * @module slices/pptx/ui/store/pptx-render-progress-store
 * @description Store reativa singleton para progresso em tempo real da fila de renderização PPTX/PDF.
 */

import { wsStore } from '@ui/core/sync/ws-client';
import type { PptxRenderProgress } from '../../contracts/pptx-contracts';

const IDLE_PROGRESS: PptxRenderProgress = {
  status: 'idle',
  activeDeckId: null,
  activeDeckTitle: null,
  currentSlide: 0,
  totalSlides: 0,
  completedDecks: 0,
  totalDecks: 0,
  queueRemaining: 0,
  queuedDeckIds: [],
};

let currentProgress: PptxRenderProgress = IDLE_PROGRESS;
const listeners = new Set<() => void>();
let isSubscribedToWs = false;

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

function ensureWsSubscription(): void {
  if (isSubscribedToWs) return;
  isSubscribedToWs = true;
  wsStore.subscribePptxRenderProgress(nextProgress => {
    currentProgress = nextProgress;
    notifyListeners();
  });
}

/**
 * Store externa consumida via `useSyncExternalStore` para exibir loading por card e barra de progresso.
 */
export const pptxRenderProgressStore = {
  subscribe(listener: () => void): () => void {
    ensureWsSubscription();
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  getSnapshot(): PptxRenderProgress {
    ensureWsSubscription();
    return currentProgress;
  },

  /**
   * Hidrata o snapshot de progresso manualmente (ex.: resposta imediata do auto-sync no reload).
   *
   * @param nextProgress - Snapshot retornado pelo daemon.
   */
  setProgressSnapshot(nextProgress: PptxRenderProgress): void {
    ensureWsSubscription();
    currentProgress = nextProgress;
    notifyListeners();
  },
};
