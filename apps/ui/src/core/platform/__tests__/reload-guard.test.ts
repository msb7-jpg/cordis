/**
 * @module ui/core/platform/__tests__/reload-guard.test
 * @description Testes unitários para a guarda de `beforeunload` e confirmação customizada de `Ctrl+R`/`F5`.
 */

import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { Window } from 'happy-dom';
import { installReloadGuard } from '../reload-guard';

describe('installReloadGuard', () => {
  let domWindow: Window | null = null;
  let cleanup: (() => void) | null = null;
  const originalWindow = globalThis.window;

  beforeEach(() => {
    domWindow = new Window({ url: 'http://localhost:3000/' });
    Object.defineProperty(globalThis, 'window', { value: domWindow, configurable: true, writable: true });
  });

  afterEach(() => {
    cleanup?.();
    cleanup = null;
    domWindow?.close();
    domWindow = null;
    Object.defineProperty(globalThis, 'window', { value: originalWindow, configurable: true, writable: true });
  });

  it('previne beforeunload somente quando há áudio ou projeção ativa', () => {
    let active = false;
    cleanup = installReloadGuard({ isActive: () => active, blockShortcuts: false });
    const EventCtor = domWindow!.Event;

    const idleEvent = new EventCtor('beforeunload', { cancelable: true });
    domWindow!.dispatchEvent(idleEvent);
    expect(idleEvent.defaultPrevented).toBe(false);

    active = true;
    const activeEvent = new EventCtor('beforeunload', { cancelable: true });
    domWindow!.dispatchEvent(activeEvent);
    expect(activeEvent.defaultPrevented).toBe(true);
  });

  it('abre confirmação customizada no Ctrl+R/F5 e libera unload somente após confirmar', async () => {
    let reloadCount = 0;
    let promptCount = 0;
    let shouldConfirm = false;

    cleanup = installReloadGuard({
      isActive: () => true,
      blockShortcuts: true,
      onReloadRequest: async () => {
        promptCount += 1;
        return shouldConfirm;
      },
      performReload: () => {
        reloadCount += 1;
      },
    });
    const EventCtor = domWindow!.Event;
    const KeyEventCtor = domWindow!.KeyboardEvent;

    const ctrlR = new KeyEventCtor('keydown', { key: 'r', ctrlKey: true, cancelable: true });
    domWindow!.dispatchEvent(ctrlR);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(ctrlR.defaultPrevented).toBe(true);
    expect(promptCount).toBe(1);
    expect(reloadCount).toBe(0);

    shouldConfirm = true;
    const keyF5 = new KeyEventCtor('keydown', { key: 'F5', cancelable: true });
    domWindow!.dispatchEvent(keyF5);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(keyF5.defaultPrevented).toBe(true);
    expect(promptCount).toBe(2);
    expect(reloadCount).toBe(1);

    const afterConfirmUnload = new EventCtor('beforeunload', { cancelable: true });
    domWindow!.dispatchEvent(afterConfirmUnload);
    expect(afterConfirmUnload.defaultPrevented).toBe(false);

    const ctrlShiftR = new KeyEventCtor('keydown', {
      key: 'r',
      ctrlKey: true,
      shiftKey: true,
      cancelable: true,
    });
    domWindow!.dispatchEvent(ctrlShiftR);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(ctrlShiftR.defaultPrevented).toBe(true);
    expect(promptCount).toBe(3);

    const ctrlP = new KeyEventCtor('keydown', { key: 'p', ctrlKey: true, cancelable: true });
    domWindow!.dispatchEvent(ctrlP);
    expect(ctrlP.defaultPrevented).toBe(true);

    const ctrlJ = new KeyEventCtor('keydown', { key: 'j', ctrlKey: true, cancelable: true });
    domWindow!.dispatchEvent(ctrlJ);
    expect(ctrlJ.defaultPrevented).toBe(true);

    const keyF7 = new KeyEventCtor('keydown', { key: 'F7', cancelable: true });
    domWindow!.dispatchEvent(keyF7);
    expect(keyF7.defaultPrevented).toBe(true);
  });

  it('bloqueia Ctrl+J mesmo em sub-apps (/projector) quando blockBrowserAccelerators está ativo', () => {
    domWindow!.close();
    domWindow = new Window({ url: 'http://localhost:3000/projector' });
    Object.defineProperty(globalThis, 'window', { value: domWindow, configurable: true, writable: true });

    cleanup = installReloadGuard({ isActive: () => true, blockShortcuts: false, blockBrowserAccelerators: true });
    const KeyEventCtor = domWindow.KeyboardEvent;
    const ctrlJ = new KeyEventCtor('keydown', { key: 'j', ctrlKey: true, cancelable: true });
    domWindow.dispatchEvent(ctrlJ);
    expect(ctrlJ.defaultPrevented).toBe(true);
  });
});
