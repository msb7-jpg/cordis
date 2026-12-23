import { describe, it, expect } from 'bun:test';
import { CordisWebSocketStore } from '../ws-client';
import { INITIAL_SCREEN_STATE } from '@cordis/core';

describe('CordisWebSocketStore (External Store)', () => {
  it('inicializa no estado desconectado com ScreenState padrão', () => {
    const store = new CordisWebSocketStore('ws://localhost:9999');
    expect(store.getConnectionSnapshot()).toBe(false);
    expect(store.getSnapshot()).toEqual(INITIAL_SCREEN_STATE);
  });

  it('permite inscrição e cancelamento de ouvintes de estado', () => {
    const store = new CordisWebSocketStore('ws://localhost:9999');
    let called = false;
    const unsubscribe = store.subscribeState(() => {
      called = true;
    });

    expect(typeof unsubscribe).toBe('function');
    unsubscribe();
    expect(called).toBe(false);
  });

  it('permite inscrição e cancelamento de ouvintes de conexão', () => {
    const store = new CordisWebSocketStore('ws://localhost:9999');
    let called = false;
    const unsubscribe = store.subscribeConnection(() => {
      called = true;
    });

    expect(typeof unsubscribe).toBe('function');
    unsubscribe();
    expect(called).toBe(false);
  });
});
