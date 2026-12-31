/**
 * @module ui/components/ui/__tests__/modal.test
 * @description Testes da pilha global de modais (Escape fecha apenas o topo) e do DeferredModalMount (unmount pós-exit).
 */

import { describe, expect, it, mock } from 'bun:test';
import { act, useEffect, useState } from 'react';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { DeferredModalMount, Modal } from '../modal';

describe('Modal stack & DeferredModalMount', () => {
  it('fecha apenas o modal no topo da pilha ao pressionar Escape', async () => {
    const closeParent = mock(() => undefined);
    const closeChild = mock(() => undefined);

    function StackedModals() {
      const [parentOpen, setParentOpen] = useState(true);
      const [childOpen, setChildOpen] = useState(true);

      return (
        <>
          <Modal
            isOpen={parentOpen}
            onClose={() => {
              closeParent();
              setParentOpen(false);
            }}
            testId="parent-modal"
          >
            <div>Parent</div>
          </Modal>
          <Modal
            isOpen={childOpen}
            onClose={() => {
              closeChild();
              setChildOpen(false);
            }}
            testId="child-modal"
          >
            <div>Child</div>
          </Modal>
        </>
      );
    }

    await renderInHappyDom(<StackedModals />, async view => {
      view.keyDown(window, 'Escape');
      expect(closeChild).toHaveBeenCalledTimes(1);
      expect(closeParent).toHaveBeenCalledTimes(0);

      view.keyDown(window, 'Escape');
      expect(closeParent).toHaveBeenCalledTimes(1);
    });
  });

  it('desmonta o conteúdo após o delay de saída para resetar estado interno ao reabrir', async () => {
    const onMount = mock(() => undefined);

    function Probe() {
      useEffect(() => {
        onMount();
      }, []);
      return <span data-testid="probe">mounted</span>;
    }

    function Harness() {
      const [isOpen, setIsOpen] = useState(true);
      return (
        <div>
          <button type="button" data-testid="toggle" onClick={() => setIsOpen(prev => !prev)}>
            toggle
          </button>
          <DeferredModalMount isOpen={isOpen} unmountDelayMs={15}>
            <Probe />
          </DeferredModalMount>
        </div>
      );
    }

    await renderInHappyDom(<Harness />, async view => {
      const toggle = view.container.querySelector('[data-testid="toggle"]');
      expect(toggle).not.toBeNull();
      expect(view.container.querySelector('[data-testid="probe"]')).not.toBeNull();
      expect(onMount).toHaveBeenCalledTimes(1);

      view.click(toggle as Element);
      expect(view.container.querySelector('[data-testid="probe"]')).not.toBeNull();

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 40));
      });
      expect(view.container.querySelector('[data-testid="probe"]')).toBeNull();

      view.click(toggle as Element);
      expect(view.container.querySelector('[data-testid="probe"]')).not.toBeNull();
      expect(onMount).toHaveBeenCalledTimes(2);
    });
  });
});
