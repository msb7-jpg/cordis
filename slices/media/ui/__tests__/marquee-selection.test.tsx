/**
 * @module slices/media/ui/__tests__/marquee-selection.test
 * @description Testes unitários para seleção em lote (`Ctrl/Cmd+A`, guardas de foco/overlay e `LibrarySelectionBar`).
 */

import { act, useRef } from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { useMarqueeSelection } from '@ui/core/hooks/useMarqueeSelection';
import { shouldIgnoreMarqueeStart } from '@ui/core/utils/marquee-selection-helpers';
import { LibrarySelectionBar } from '../components/grid/LibrarySelectionBar';

function MarqueeHarness({
  orderedIds,
  enableSelectAll = true,
  onSnapshot,
}: {
  orderedIds: string[];
  enableSelectAll?: boolean;
  onSnapshot?: (ids: string[]) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const marquee = useMarqueeSelection({ containerRef, orderedIds, enableSelectAll });
  onSnapshot?.(Array.from(marquee.selectedIds));

  return (
    <div ref={containerRef} data-testid="marquee-root">
      <input data-testid="search-input" type="text" />
      <LibrarySelectionBar selectedCount={marquee.selectedIds.size} onClearSelection={marquee.clearSelection} />
      <span data-testid="selected-count">{marquee.selectedIds.size}</span>
    </div>
  );
}

describe('useMarqueeSelection (Ctrl/Cmd+A) & LibrarySelectionBar', () => {
  it('intercepta Ctrl+A fora de input, ignora dentro de input/Ctrl+Shift+A/overlay', async () => {
    const latestIds: string[][] = [];
    await renderInHappyDom(
      <MarqueeHarness orderedIds={['m1', 'm2', 'm3']} onSnapshot={ids => latestIds.push(ids)} />,
      async ({ container }) => {
        const input = container.querySelector('[data-testid="search-input"]')!;
        const inputCtrlA = new window.KeyboardEvent('keydown', {
          key: 'a',
          ctrlKey: true,
          cancelable: true,
          bubbles: true,
        });
        input.dispatchEvent(inputCtrlA);
        expect(inputCtrlA.defaultPrevented).toBe(false);

        const ctrlShiftA = new window.KeyboardEvent('keydown', {
          key: 'a',
          ctrlKey: true,
          shiftKey: true,
          cancelable: true,
          bubbles: true,
        });
        window.dispatchEvent(ctrlShiftA);
        expect(ctrlShiftA.defaultPrevented).toBe(false);

        const dialog = document.createElement('div');
        dialog.setAttribute('role', 'dialog');
        document.body.appendChild(dialog);
        try {
          const overlayCtrlA = new window.KeyboardEvent('keydown', {
            key: 'a',
            ctrlKey: true,
            cancelable: true,
            bubbles: true,
          });
          window.dispatchEvent(overlayCtrlA);
          expect(overlayCtrlA.defaultPrevented).toBe(false);
        } finally {
          dialog.remove();
        }

        const validCtrlA = new window.KeyboardEvent('keydown', {
          key: 'a',
          ctrlKey: true,
          cancelable: true,
          bubbles: true,
        });
        await act(async () => {
          window.dispatchEvent(validCtrlA);
          await new Promise(resolve => setTimeout(resolve, 10));
        });
        expect(validCtrlA.defaultPrevented).toBe(true);
      },
    );
  });

  it('exibe rótulos singular/plural e dispara onClearSelection em LibrarySelectionBar', async () => {
    const onClear = mock(() => undefined);
    await renderInHappyDom(<LibrarySelectionBar selectedCount={1} onClearSelection={onClear} />, ({ container }) => {
      expect(container.textContent).toContain('1 item selecionado');
    });

    await renderInHappyDom(
      <LibrarySelectionBar selectedCount={3} onClearSelection={onClear} />,
      ({ container, click }) => {
        expect(container.textContent).toContain('3 itens selecionados');
        const clearBtn = container.querySelector('button[aria-label="Limpar seleção"]');
        expect(clearBtn).not.toBeNull();
        click(clearBtn!);
        expect(onClear).toHaveBeenCalledTimes(1);
      },
    );
  });

  it('ignora início de marquee em touch, scrollbar e thumb do ScrollArea', () => {
    const container = document.createElement('div');
    const thumb = document.createElement('div');
    thumb.setAttribute('data-slot', 'scroll-area-thumb');
    container.appendChild(thumb);

    const makeEvent = (overrides: Partial<React.PointerEvent<HTMLElement>>) =>
      ({
        button: 0,
        pointerType: 'mouse',
        clientX: 10,
        clientY: 10,
        target: container,
        ...overrides,
      }) as React.PointerEvent<HTMLElement>;

    expect(shouldIgnoreMarqueeStart(makeEvent({ pointerType: 'touch' }), container)).toBe(true);
    expect(shouldIgnoreMarqueeStart(makeEvent({ target: thumb }), container)).toBe(true);
    expect(shouldIgnoreMarqueeStart(makeEvent({ button: 2 }), container)).toBe(true);
    expect(shouldIgnoreMarqueeStart(makeEvent({}), container)).toBe(false);
  });
});
