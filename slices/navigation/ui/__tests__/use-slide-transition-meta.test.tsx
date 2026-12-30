/**
 * @module slices/navigation/ui/__tests__/use-slide-transition-meta.test
 * @description Testes happy/edge para resolução de direção e perfil de transição (Texto vs Mídia/PPTX).
 */

import { describe, expect, it } from 'bun:test';
import { act, useSyncExternalStore } from 'react';
import type { MasterMode } from '@cordis/core';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { DEFAULT_PROJECTOR_CONFIG, type ProjectorDisplayConfig } from '../../contracts/projector-contracts';
import { useSlideTransitionMeta } from '../hooks/useSlideTransitionMeta';

interface ProbeInput {
  mode: MasterMode;
  itemKey: string;
  slideIndex: number;
  config: ProjectorDisplayConfig;
}

function createProbeStore(initial: ProbeInput) {
  let current = initial;
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => current,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    update: (next: ProbeInput) => {
      current = next;
      for (const listener of listeners) listener();
    },
  };
}

function Probe({
  store,
  onCapture,
}: {
  store: ReturnType<typeof createProbeStore>;
  onCapture: (meta: ReturnType<typeof useSlideTransitionMeta>) => void;
}) {
  const value = useSyncExternalStore(store.subscribe, store.getSnapshot);
  onCapture(useSlideTransitionMeta(value.mode, value.itemKey, value.slideIndex, value.config));
  return null;
}

describe('useSlideTransitionMeta', () => {
  const config: ProjectorDisplayConfig = {
    ...DEFAULT_PROJECTOR_CONFIG,
    textTransition: 'slide',
    textTransitionMs: 220,
    mediaTransition: 'zoom',
    mediaTransitionMs: 360,
  };

  it('usa direção +1/-1 em passos sequenciais no mesmo item e fade em saltos (happy + edge)', async () => {
    const store = createProbeStore({ mode: 'SONG', itemKey: 'song-1', slideIndex: 0, config });
    let captured: ReturnType<typeof useSlideTransitionMeta> | null = null;
    const capture = (meta: ReturnType<typeof useSlideTransitionMeta>) => {
      captured = meta;
    };

    await renderInHappyDom(<Probe store={store} onCapture={capture} />, async () => {
      expect(captured?.durationMs).toBe(220);

      await act(async () => {
        store.update({ mode: 'SONG', itemKey: 'song-1', slideIndex: 1, config });
      });
      expect(captured).toEqual({ preset: 'slide', durationMs: 220, direction: 1 });

      await act(async () => {
        store.update({ mode: 'SONG', itemKey: 'song-1', slideIndex: 0, config });
      });
      expect(captured).toEqual({ preset: 'slide', durationMs: 220, direction: -1 });

      await act(async () => {
        store.update({ mode: 'SONG', itemKey: 'song-1', slideIndex: 3, config });
      });
      expect(captured?.preset).toBe('fade');
    });
  });

  it('usa perfil mediaTransition para PPTX e força none quando desabilitado', async () => {
    const store = createProbeStore({ mode: 'PPTX', itemKey: 'deck-1', slideIndex: 0, config });
    let captured: ReturnType<typeof useSlideTransitionMeta> | null = null;
    const capture = (meta: ReturnType<typeof useSlideTransitionMeta>) => {
      captured = meta;
    };

    await renderInHappyDom(<Probe store={store} onCapture={capture} />, async () => {
      await act(async () => {
        store.update({ mode: 'PPTX', itemKey: 'deck-1', slideIndex: 1, config });
      });
      expect(captured).toEqual({ preset: 'zoom', durationMs: 360, direction: 1 });

      await act(async () => {
        store.update({
          mode: 'PPTX',
          itemKey: 'deck-1',
          slideIndex: 2,
          config: { ...config, mediaTransition: 'none' },
        });
      });
      expect(captured?.preset).toBe('none');
    });
  });
});
