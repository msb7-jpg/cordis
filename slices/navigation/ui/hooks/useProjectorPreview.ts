/**
 * @module slices/navigation/ui/hooks/useProjectorPreview
 * @description Hook de congelamento de estado (freeze) e escalonamento proporcional 16:9 do preview do projetor.
 */

import { useEffect, useRef, type RefObject } from 'react';
import { useSignal } from '@preact/signals-react';
import type { ScreenState } from '@cordis/core';

/**
 * Resultado do hook de preview e congelamento do telão.
 */
interface ProjectorPreviewState {
  effectiveState: ScreenState;
  previewWrapperRef: RefObject<HTMLDivElement | null>;
  previewScale: number;
}

/**
 * Gerencia congelamento de saída (freeze) e fator de escala proporcional para o preview.
 *
 * @param state - Estado atual da tela de projeção.
 * @param isPreview - Indica se o componente está renderizando em modo miniatura.
 * @param referenceWidth - Largura virtual configurada para o palco (ex.: `1920`).
 * @returns Estado efetivo (respeitando freeze), referência do wrapper e escala calculada.
 */
export function useProjectorPreview(
  state: ScreenState,
  isPreview: boolean,
  referenceWidth = 1920,
): ProjectorPreviewState {
  const frozenState = useSignal<ScreenState>(state);
  const previewWrapperRef = useRef<HTMLDivElement | null>(null);
  const previewScale = useSignal(0.2);

  useEffect(() => {
    if (!state.outputControl.freeze) {
      frozenState.value = state;
    }
  }, [state, frozenState]);

  useEffect(() => {
    if (!isPreview) return;
    const wrapper = previewWrapperRef.current;
    if (!wrapper) return;

    const safeReferenceWidth = referenceWidth > 0 ? referenceWidth : 1920;
    const updateScale = () => {
      const width = wrapper.clientWidth;
      if (width > 0) {
        previewScale.value = width / safeReferenceWidth;
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(wrapper);
    return () => observer.disconnect();
  }, [isPreview, previewScale, referenceWidth]);

  return {
    effectiveState: state.outputControl.freeze ? frozenState.value : state,
    previewWrapperRef,
    previewScale: previewScale.value,
  };
}
