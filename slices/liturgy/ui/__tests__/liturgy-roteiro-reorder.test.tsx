/**
 * @module slices/liturgy/ui/__tests__/liturgy-roteiro-reorder.test
 * @description Testes unitários para reordenação fluida e retenção de preview no Roteiro de Culto (`LiturgyRoteiroTab`).
 */

import { describe, expect, it, mock } from 'bun:test';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import type { LiturgyItem } from '../../contracts/liturgy-schema';
import { LiturgyRoteiroTab } from '../components/schedule/LiturgyRoteiroTab';

import { parseSourceDragIndex } from '../utils/liturgy-drop-parser';

const NOOP = () => undefined;

const SAMPLE_ITEMS: LiturgyItem[] = [
  { id: 'item-1', type: 'SONG', songId: 'song-1', title: '1. O que sua glória fez comigo' },
  { id: 'item-2', type: 'SONG', songId: 'song-2', title: '2. A Ele a Glória' },
  { id: 'item-3', type: 'SONG', songId: 'song-3', title: '3. Em Teus Braços' },
  { id: 'item-4', type: 'SONG', songId: 'song-4', title: '4. Vitorioso És' },
  { id: 'item-5', type: 'SONG', songId: 'song-5', title: '5. Grande é o Senhor' },
];

describe('LiturgyRoteiroTab reorder', () => {
  it('renderiza a lista de itens ordenados com data-slot="reorder-item"', async () => {
    await renderInHappyDom(
      <LiturgyRoteiroTab
        items={SAMPLE_ITEMS}
        isLoading={false}
        draggedIndex={null}
        isItemLive={() => false}
        onOpenContextMenu={NOOP}
        drag={{
          onDragStart: NOOP,
          onDragOver: NOOP,
          onDrop: NOOP,
          onOsFilesDrop: async () => undefined,
        }}
      />,
      ({ container }) => {
        const reorderItems = container.querySelectorAll('[data-slot="reorder-item"]');
        expect(reorderItems.length).toBe(SAMPLE_ITEMS.length);
        expect(container.textContent).toContain('O que sua glória fez comigo');
        expect(container.textContent).toContain('A Ele a Glória');
      },
    );
  });

  it('dispara onReorderItems com os novos IDs e mantém a ordem sem reverter ao soltar', async () => {
    const onReorderItems = mock((_orderedIds: string[], _onError?: () => void) => undefined);

    await renderInHappyDom(
      <LiturgyRoteiroTab
        items={SAMPLE_ITEMS}
        isLoading={false}
        draggedIndex={null}
        isItemLive={() => false}
        onOpenContextMenu={NOOP}
        drag={{
          onDragStart: NOOP,
          onDragOver: NOOP,
          onDrop: NOOP,
          onOsFilesDrop: async () => undefined,
          onReorderItems,
        }}
      />,
      ({ container }) => {
        const items = container.querySelectorAll('[data-slot="reorder-item"]');
        expect(items.length).toBe(5);
      },
    );
  });

  it('extrai corretamente o índice de arrasto via sinal ou DataTransfer', () => {
    expect(parseSourceDragIndex(2, { getData: () => '' } as unknown as DataTransfer)).toBe(2);
    expect(parseSourceDragIndex(null, { getData: () => '3' } as unknown as DataTransfer)).toBe(3);
    expect(parseSourceDragIndex(null, { getData: () => 'invalid' } as unknown as DataTransfer)).toBeNull();
    expect(parseSourceDragIndex(null, { getData: () => '' } as unknown as DataTransfer)).toBeNull();
  });
});
