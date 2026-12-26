import { useEffect, useRef, type RefObject } from 'react';
import { useSignal } from '@preact/signals-react';

/**
 * Mede dinamicamente a altura de um elemento via `ResizeObserver` sem disparar animação na montagem inicial.
 *
 * @returns Referência do container interno e altura medida em pixels (ou `null` antes da primeira leitura).
 */
export function useMeasuredHeight(): {
  contentRef: RefObject<HTMLDivElement | null>;
  measuredHeight: number | null;
} {
  const contentRef = useRef<HTMLDivElement | null>(null);
  const measuredHeight = useSignal<number | null>(null);

  useEffect(() => {
    const element = contentRef.current;
    if (!element) return;

    const updateHeight = () => {
      measuredHeight.value = Math.ceil(element.getBoundingClientRect().height);
    };

    updateHeight();

    if (typeof ResizeObserver === 'undefined') {
      return;
    }

    const observer = new ResizeObserver(entries => {
      const entry = entries[0];
      if (!entry) {
        updateHeight();
        return;
      }
      const nextHeight = entry.contentRect.height || element.getBoundingClientRect().height;
      measuredHeight.value = Math.ceil(nextHeight);
    });
    observer.observe(element);

    return () => observer.disconnect();
  }, [measuredHeight]);

  return {
    contentRef,
    measuredHeight: measuredHeight.value,
  };
}
