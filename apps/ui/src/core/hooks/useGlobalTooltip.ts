/**
 * @module ui/core/hooks/useGlobalTooltip
 * @description Intercepta atributos `title` nativos e exibe um tooltip moderno em portal com delay de hover.
 */

import { useEffect, useRef } from 'react';
import { useSignal } from '@preact/signals-react';

/**
 * Estado reativo de um tooltip exibido em portal sobre o elemento ancorado.
 */
interface ActiveTooltipState {
  text: string;
  anchorRect: DOMRect;
}

const DEFAULT_DELAY_MS = 450;
const STASH_ATTR = 'data-cordis-tooltip';
const TITLE_ATTR = 'title';
const ESCAPE_KEY = 'Escape' as const;
const TOUCH_POINTER_TYPE = 'touch' as const;

function findTitleHost(node: EventTarget | null): HTMLElement | null {
  if (!(node instanceof Element)) return null;
  const host = node.closest(`[${TITLE_ATTR}], [${STASH_ATTR}]`);
  return host instanceof HTMLElement ? host : null;
}

function stashNativeTitle(element: HTMLElement): string | null {
  const nativeTitle = element.getAttribute(TITLE_ATTR);
  if (nativeTitle && nativeTitle.trim().length > 0) {
    element.setAttribute(STASH_ATTR, nativeTitle);
    element.removeAttribute(TITLE_ATTR);
    return nativeTitle;
  }
  const stashed = element.getAttribute(STASH_ATTR);
  return stashed && stashed.trim().length > 0 ? stashed : null;
}

function restoreNativeTitle(element: HTMLElement | null): void {
  if (!element) return;
  const stashed = element.getAttribute(STASH_ATTR);
  if (stashed !== null) {
    if (!element.hasAttribute(TITLE_ATTR)) {
      element.setAttribute(TITLE_ATTR, stashed);
    }
    element.removeAttribute(STASH_ATTR);
  }
}

/**
 * Monitora hover e foco no documento para substituir tooltips nativos instantâneos
 * por um tooltip estilizado em portal exibido somente após `delayMs` de permanência.
 *
 * @param delayMs - Tempo de espera em milissegundos antes de exibir o tooltip.
 * @returns Estado ativo do tooltip ou `null`.
 */
export function useGlobalTooltip(delayMs = DEFAULT_DELAY_MS): ActiveTooltipState | null {
  const active = useSignal<ActiveTooltipState | null>(null);
  const timerRef = useRef<number | null>(null);
  const hostRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const clearTimer = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const hideTooltip = () => {
      clearTimer();
      restoreNativeTitle(hostRef.current);
      hostRef.current = null;
      active.value = null;
    };

    const scheduleShow = (host: HTMLElement) => {
      if (hostRef.current === host) return;
      hideTooltip();
      const text = stashNativeTitle(host);
      if (!text) return;
      hostRef.current = host;
      timerRef.current = window.setTimeout(() => {
        if (hostRef.current !== host || !host.isConnected) return;
        active.value = { text, anchorRect: host.getBoundingClientRect() };
      }, delayMs);
    };

    const handlePointerOver = (event: PointerEvent) => {
      if (event.pointerType === TOUCH_POINTER_TYPE) return;
      const host = findTitleHost(event.target);
      if (!host) {
        hideTooltip();
        return;
      }
      scheduleShow(host);
    };

    const handlePointerOut = (event: PointerEvent) => {
      const current = hostRef.current;
      if (!current) return;
      const related = event.relatedTarget as Node | null;
      if (related && current.contains(related)) return;
      hideTooltip();
    };

    const handleFocusIn = (event: FocusEvent) => {
      const host = findTitleHost(event.target);
      if (!host) return;
      const isKeyboardFocus = typeof host.matches === 'function' ? host.matches(':focus-visible') : false;
      if (isKeyboardFocus) scheduleShow(host);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === ESCAPE_KEY) hideTooltip();
    };

    document.addEventListener('pointerover', handlePointerOver, true);
    document.addEventListener('pointerout', handlePointerOut, true);
    document.addEventListener('pointerdown', hideTooltip, true);
    document.addEventListener('focusin', handleFocusIn, true);
    document.addEventListener('focusout', hideTooltip, true);
    document.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('scroll', hideTooltip, true);
    window.addEventListener('resize', hideTooltip);

    return () => {
      hideTooltip();
      document.removeEventListener('pointerover', handlePointerOver, true);
      document.removeEventListener('pointerout', handlePointerOut, true);
      document.removeEventListener('pointerdown', hideTooltip, true);
      document.removeEventListener('focusin', hideTooltip, true);
      document.removeEventListener('focusout', hideTooltip, true);
      document.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('scroll', hideTooltip, true);
      window.removeEventListener('resize', hideTooltip);
    };
  }, [delayMs, active]);

  return active.value;
}
