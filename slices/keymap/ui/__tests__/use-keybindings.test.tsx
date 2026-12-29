/**
 * @module slices/keymap/ui/__tests__/use-keybindings.test
 * @description Testes da hierarquia de `Escape` em `useKeybindings` (paridade Holyrics).
 */

import { describe, expect, it, mock } from 'bun:test';
import { renderInHappyDom } from '@ui/core/testing/happy-dom-harness';
import { useKeybindings } from '../hooks/useKeybindings';
import type { KeyActionId } from '../../contracts/keymap-contracts';

function KeybindingHarness({
  isModalOpen = false,
  onAction,
}: {
  isModalOpen?: boolean;
  onAction: (actionId: KeyActionId) => void;
}) {
  useKeybindings({ isModalOpen, onAction });
  return null;
}

describe('useKeybindings ESC hierarchy', () => {
  it('dispatches NAV_CLEAR when no overlay is open', async () => {
    const onAction = mock(() => {});
    await renderInHappyDom(<KeybindingHarness onAction={onAction} />, () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      expect(onAction).toHaveBeenCalledWith('NAV_CLEAR');
    });
  });

  it('suppresses NAV_CLEAR when isModalOpen is true', async () => {
    const onAction = mock(() => {});
    await renderInHappyDom(<KeybindingHarness isModalOpen={true} onAction={onAction} />, () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      expect(onAction).not.toHaveBeenCalled();
    });
  });

  it('suppresses NAV_CLEAR when a Radix popper or dialog is mounted in DOM', async () => {
    const onAction = mock(() => {});
    await renderInHappyDom(<KeybindingHarness onAction={onAction} />, () => {
      const popper = document.createElement('div');
      popper.setAttribute('data-radix-popper-content-wrapper', '');
      document.body.appendChild(popper);

      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      expect(onAction).not.toHaveBeenCalled();
      popper.remove();
    });
  });

  it('suppresses OPEN_KEYMAP when focused inside a Monaco editor or when a modal is open', async () => {
    const onAction = mock(() => {});
    await renderInHappyDom(<KeybindingHarness onAction={onAction} />, () => {
      const monacoRoot = document.createElement('div');
      monacoRoot.className = 'monaco-editor';
      const inner = document.createElement('div');
      monacoRoot.appendChild(inner);
      document.body.appendChild(monacoRoot);

      inner.dispatchEvent(
        new KeyboardEvent('keydown', { key: '/', code: 'Slash', ctrlKey: true, bubbles: true, cancelable: true }),
      );
      expect(onAction).not.toHaveBeenCalled();
      monacoRoot.remove();
    });

    const onActionModal = mock(() => {});
    await renderInHappyDom(<KeybindingHarness isModalOpen={true} onAction={onActionModal} />, () => {
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: '/', code: 'Slash', ctrlKey: true, bubbles: true, cancelable: true }),
      );
      expect(onActionModal).not.toHaveBeenCalled();
    });
  });
});
