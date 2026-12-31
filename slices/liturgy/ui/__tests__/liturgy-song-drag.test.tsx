/**
 * @module slices/liturgy/ui/__tests__/liturgy-song-drag.test
 * @description Testes unitários para preservação do drag de músicas e helpers puros do roteiro.
 */

import { describe, expect, it } from 'bun:test';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import type { LiturgyItem } from '../../contracts/liturgy-schema';
import { useLeftColumnTabs } from '../hooks/useLeftColumnTabs';
import {
  insertLiturgyBatch,
  moveLiturgyItemByIndex,
  moveLiturgyItemRelative,
} from '../utils/liturgy-controller-helpers';

const SAMPLE_ITEMS: LiturgyItem[] = [
  { id: 'item-1', type: 'SONG', title: 'Música 1', songId: 'song-1' },
  { id: 'item-2', type: 'SONG', title: 'Música 2', songId: 'song-2' },
  { id: 'item-3', type: 'SONG', title: 'Música 3', songId: 'song-3' },
];

function createDragEvent(types: string[]) {
  let prevented = false;
  const dataTransfer = {
    types,
    dropEffect: 'none',
  } as unknown as DataTransfer;
  const event = {
    preventDefault: () => {
      prevented = true;
    },
    dataTransfer,
  } as unknown as React.DragEvent;
  return { event, dataTransfer, wasPrevented: () => prevented };
}

describe('liturgy-controller-helpers', () => {
  it('move itens por índice e posição relativa sem mutar o array original', () => {
    const moved = moveLiturgyItemByIndex(SAMPLE_ITEMS, 0, 2);
    expect(moved?.map(item => item.id)).toEqual(['item-2', 'item-3', 'item-1']);
    expect(SAMPLE_ITEMS.map(item => item.id)).toEqual(['item-1', 'item-2', 'item-3']);

    expect(moveLiturgyItemRelative(SAMPLE_ITEMS, 'item-2', -1)?.map(item => item.id)).toEqual([
      'item-2',
      'item-1',
      'item-3',
    ]);
    expect(moveLiturgyItemRelative(SAMPLE_ITEMS, 'item-1', -1)).toBeNull();
  });

  it('insere lotes no índice indicado ou no final', () => {
    const extra: LiturgyItem[] = [{ id: 'item-4', type: 'SONG', title: 'Música 4', songId: 'song-4' }];
    expect(insertLiturgyBatch(SAMPLE_ITEMS, extra, 1).map(item => item.id)).toEqual([
      'item-1',
      'item-4',
      'item-2',
      'item-3',
    ]);
  });
});

describe('useLeftColumnTabs drag preservation', () => {
  it('não desmonta a aba de origem ao arrastar item interno sobre a aba Roteiro', async () => {
    let captured: ReturnType<typeof useLeftColumnTabs> | null = null;
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    function Harness() {
      captured = useLeftColumnTabs(() => undefined);
      return null;
    }

    await renderInHappyDom(
      <QueryClientProvider client={queryClient}>
        <Harness />
      </QueryClientProvider>,
      async () => {
        expect(captured).not.toBeNull();
        captured!.selectTab('LETRAS');
        expect(captured!.activeTab.value).toBe('LETRAS');

        const drag = createDragEvent(['application/cordis-item']);
        captured!.handleRoteiroTabDragOver(drag.event);

        expect(drag.wasPrevented()).toBe(true);
        expect(drag.dataTransfer.dropEffect).toBe('copy');
        expect(captured!.isRoteiroDropHover.value).toBe(true);

        await new Promise(resolve => setTimeout(resolve, 420));
        expect(captured!.activeTab.value).toBe('LETRAS');
      },
    );
  });
});
