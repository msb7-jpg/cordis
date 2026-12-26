/**
 * @module apps/ui/src/components/ui/motion/__tests__/animated-height.test
 * @description Testes unitários do primitive `AnimatedHeight` com mock de `ResizeObserver`.
 */

import { describe, expect, it } from 'bun:test';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { AnimatedHeight } from '../animated-height';

class MockResizeObserver {
  public observe(): void {}
  public unobserve(): void {}
  public disconnect(): void {}
}

describe('AnimatedHeight', () => {
  it('renders wrapper with data-slot and inner children cleanly', async () => {
    const previousObserver = globalThis.ResizeObserver;
    globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
    try {
      await renderInHappyDom(
        <AnimatedHeight>
          <p data-testid="inner-content">Conteúdo dinâmico</p>
        </AnimatedHeight>,
        ({ container }) => {
          const wrapper = container.querySelector('[data-slot="animated-height"]');
          expect(wrapper).not.toBeNull();
          expect(wrapper?.className).toContain('overflow-hidden');
          expect(container.querySelector('[data-testid="inner-content"]')?.textContent).toBe('Conteúdo dinâmico');
        },
      );
    } finally {
      globalThis.ResizeObserver = previousObserver;
    }
  });
});
