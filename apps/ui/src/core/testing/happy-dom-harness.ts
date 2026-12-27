/**
 * @module ui/core/testing/happy-dom-harness
 * @description Harness isolado com `happy-dom` e React 19 (`createRoot` + `act`) para testes interativos sem poluição global.
 */

import { Window } from 'happy-dom';
import { act, createElement, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionProvider, setSkipAnimations } from '@ui/components/ui/motion/MotionProvider';

const GLOBAL_KEYS = [
  'window',
  'document',
  'navigator',
  'HTMLElement',
  'Element',
  'Node',
  'Event',
  'MouseEvent',
  'KeyboardEvent',
  'DocumentFragment',
  'ResizeObserver',
  'MutationObserver',
  'getComputedStyle',
  'IS_REACT_ACT_ENVIRONMENT',
] as const;

class NoopResizeObserver {
  observe(): void {
    // No-op em ambiente DOM virtual sem motor de layout.
  }

  unobserve(): void {
    // No-op em ambiente DOM virtual sem motor de layout.
  }

  disconnect(): void {
    // No-op em ambiente DOM virtual sem motor de layout.
  }
}

type GlobalKey = (typeof GLOBAL_KEYS)[number];
type SavedGlobal = { existed: boolean; value: unknown };

/**
 * Contexto retornado para inspecionar e interagir com um componente montado em `happy-dom`.
 */
interface MountedDomHandle {
  container: HTMLElement;
  click: (target: Element) => void;
  doubleClick: (target: Element) => void;
  keyDown: (target: EventTarget, key: string, options?: Omit<KeyboardEventInit, 'view'>) => void;
}

function captureGlobals(): Record<GlobalKey, SavedGlobal> {
  const saved = {} as Record<GlobalKey, SavedGlobal>;
  for (const key of GLOBAL_KEYS) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    saved[key] = { existed: descriptor !== undefined, value: descriptor?.value };
  }
  return saved;
}

function setGlobalValue(key: GlobalKey, value: unknown): void {
  Object.defineProperty(globalThis, key, {
    configurable: true,
    writable: true,
    value,
  });
}

const fallbackWindow = new Window({ url: 'http://localhost:4040' });

function installDomGlobals(domWindow: Window): void {
  setGlobalValue('window', domWindow);
  setGlobalValue('document', domWindow.document);
  setGlobalValue('navigator', domWindow.navigator);
  setGlobalValue('HTMLElement', domWindow.HTMLElement);
  setGlobalValue('Element', domWindow.Element);
  setGlobalValue('Node', domWindow.Node);
  setGlobalValue('Event', domWindow.Event);
  setGlobalValue('MouseEvent', domWindow.MouseEvent);
  setGlobalValue('KeyboardEvent', domWindow.KeyboardEvent);
  setGlobalValue('DocumentFragment', domWindow.DocumentFragment);
  setGlobalValue('ResizeObserver', NoopResizeObserver);
  setGlobalValue('MutationObserver', domWindow.MutationObserver);
  setGlobalValue('getComputedStyle', domWindow.getComputedStyle.bind(domWindow));
  setGlobalValue('IS_REACT_ACT_ENVIRONMENT', true);
}

if (typeof globalThis.window === 'undefined') {
  installDomGlobals(fallbackWindow);
}

function restoreGlobals(saved: Record<GlobalKey, SavedGlobal>): void {
  for (const key of GLOBAL_KEYS) {
    const entry = saved[key];
    if (entry.existed) {
      setGlobalValue(key, entry.value);
    }
  }
  installDomGlobals(fallbackWindow);
}

/**
 * Executa um callback assíncrono com globais `happy-dom` ativos (ex.: import dinâmico de módulos Radix UI que avaliam `canUseDOM` no import).
 *
 * @param loader - Função assíncrona executada com `window` e `document` disponíveis.
 * @returns Valor retornado por `loader`.
 */
export async function withHappyDomGlobals<T>(loader: () => Promise<T>): Promise<T> {
  const savedGlobals = captureGlobals();
  const domWindow = new Window({ url: 'http://localhost:3000' });
  installDomGlobals(domWindow);
  try {
    return await loader();
  } finally {
    restoreGlobals(savedGlobals);
  }
}

/**
 * Monta um elemento React em um `happy-dom` temporário e isolado, desmontando e restaurando globais ao final.
 *
 * @param element - Elemento React a renderizar.
 * @param assertion - Callback que executa interações e asserções sobre o DOM real.
 */
export async function renderInHappyDom(
  element: ReactElement,
  assertion: (handle: MountedDomHandle) => void | Promise<void>,
): Promise<void> {
  const savedGlobals = captureGlobals();
  const previousSkipAnimations = setSkipAnimations(true);
  const domWindow = new Window({ url: 'http://localhost:3000' });
  installDomGlobals(domWindow);

  const container = domWindow.document.createElement('div');
  domWindow.document.body.appendChild(container);
  const root = createRoot(container as unknown as HTMLElement);

  const handle: MountedDomHandle = {
    container: container as unknown as HTMLElement,
    click(target: Element) {
      act(() => {
        target.dispatchEvent(
          new domWindow.MouseEvent('click', { bubbles: true, cancelable: true }) as unknown as Event,
        );
      });
    },
    doubleClick(target: Element) {
      act(() => {
        target.dispatchEvent(
          new domWindow.MouseEvent('dblclick', { bubbles: true, cancelable: true }) as unknown as Event,
        );
      });
    },
    keyDown(target: EventTarget, key: string, options?: Omit<KeyboardEventInit, 'view'>) {
      act(() => {
        target.dispatchEvent(
          new domWindow.KeyboardEvent('keydown', {
            bubbles: true,
            cancelable: true,
            key,
            ...options,
          }) as unknown as Event,
        );
      });
    },
  };

  try {
    await act(async () => {
      root.render(createElement(MotionProvider, null, element));
    });
    await assertion(handle);
  } finally {
    try {
      await act(async () => {
        root.unmount();
      });
    } finally {
      await domWindow.happyDOM.close();
      setSkipAnimations(previousSkipAnimations);
      restoreGlobals(savedGlobals);
    }
  }
}
