/**
 * @module ui/core/platform/__tests__/reload-guard.test
 * @description Testes unitários para a guarda de `beforeunload` e bloqueio de `Ctrl+R`/`F5` durante culto ativo.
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

    const idleEvent = new domWindow!.Event('beforeunload', { cancelable: true });
    window.dispatchEvent(idleEvent);
    expect(idleEvent.defaultPrevented).toBe(false);

    active = true;
    const activeEvent = new domWindow!.Event('beforeunload', { cancelable: true });
    window.dispatchEvent(activeEvent);
    expect(activeEvent.defaultPrevented).toBe(true);
  });

  it('bloqueia Ctrl+R e F5 quando blockShortcuts está ativo, mas libera Ctrl+Shift+R', () => {
    cleanup = installReloadGuard({ isActive: () => true, blockShortcuts: true });

    const ctrlR = new domWindow!.KeyboardEvent('keydown', { key: 'r', ctrlKey: true, cancelable: true });
    window.dispatchEvent(ctrlR);
    expect(ctrlR.defaultPrevented).toBe(true);

    const keyF5 = new domWindow!.KeyboardEvent('keydown', { key: 'F5', cancelable: true });
    window.dispatchEvent(keyF5);
    expect(keyF5.defaultPrevented).toBe(true);

    const ctrlShiftR = new domWindow!.KeyboardEvent('keydown', {
      key: 'r',
      ctrlKey: true,
      shiftKey: true,
      cancelable: true,
    });
    window.dispatchEvent(ctrlShiftR);
    expect(ctrlShiftR.defaultPrevented).toBe(false);
  });
});
