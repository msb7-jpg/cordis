/**
 * @module ui/core/hooks/useScrollViewportRef
 * @description Hook leve para manter a referência ao viewport de um `ScrollArea` sem usar `useRef` diretamente em componentes.
 */

import { useRef, type RefObject } from 'react';

/**
 * Retorna uma referência estável para o elemento viewport de uma área rolável virtualizada.
 *
 * @returns Referência tipada para o elemento `HTMLDivElement` rolável.
 */
export function useScrollViewportRef(): RefObject<HTMLDivElement | null> {
  return useRef<HTMLDivElement | null>(null);
}
