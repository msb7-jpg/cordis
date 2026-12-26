/**
 * @module ui/core/hooks/__tests__/use-async-action.test
 * @description Garante idempotência contra duplo clique síncrono em `useAsyncAction`.
 */

import { describe, expect, it } from 'bun:test';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { useAsyncAction } from '../useAsyncAction';

describe('useAsyncAction', () => {
  it('ignores concurrent invocations while an action promise is in flight', async () => {
    let executions = 0;
    let releasePromise!: () => void;

    function Probe() {
      const action = useAsyncAction();
      return (
        <button
          type="button"
          data-pending={String(action.isPending)}
          onClick={() => {
            void action.run(
              () =>
                new Promise<void>(resolve => {
                  executions += 1;
                  releasePromise = resolve;
                }),
            );
          }}
        >
          Confirmar
        </button>
      );
    }

    await renderInHappyDom(<Probe />, async ({ container, click }) => {
      const button = container.querySelector('button');
      expect(button).not.toBeNull();
      if (!button) return;

      click(button);
      click(button);
      expect(executions).toBe(1);

      releasePromise();
      await Promise.resolve();
      await Promise.resolve();

      click(button);
      expect(executions).toBe(2);
      releasePromise();
    });
  });
});
