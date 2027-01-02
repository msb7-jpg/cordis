/**
 * @module slices/navigation/ui/hooks/useAutoFitContainer
 * @description Hook auxiliar que combina referência de container DOM com cálculo de auto-fit de fonte.
 */

import { useRef, type RefObject } from 'react';
import { useAutoFitText } from './useAutoFitText';

/**
 * Opções de configuração do container de texto com auto-fit.
 */
interface UseAutoFitContainerOptions {
  content: string[];
  minFontSize?: number;
  maxFontSize?: number;
  lineHeightMultiplier?: number;
  letterSpacing?: string;
  paragraphGapPx?: number;
  reservedVerticalPx?: number;
  fontFamily?: string;
}

/**
 * Retorno contendo a referência do container HTML e o tamanho de fonte ótimo calculado.
 */
interface UseAutoFitContainerResult {
  containerRef: RefObject<HTMLDivElement | null>;
  fontSize: number;
  isReady: boolean;
}

/**
 * Cria a referência do container e calcula o tamanho ideal de fonte via `useAutoFitText`.
 *
 * @param options - Conteúdo textual e limites de tamanho de fonte.
 * @returns Referência do container e métricas de fonte calculadas.
 */
export function useAutoFitContainer(options: UseAutoFitContainerOptions): UseAutoFitContainerResult {
  const {
    content,
    minFontSize,
    maxFontSize,
    lineHeightMultiplier,
    letterSpacing,
    paragraphGapPx,
    reservedVerticalPx,
    fontFamily,
  } = options;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { fontSize, isReady } = useAutoFitText({
    containerRef,
    content,
    minFontSize,
    maxFontSize,
    lineHeightMultiplier,
    letterSpacing,
    paragraphGapPx,
    reservedVerticalPx,
    fontFamily,
  });

  return { containerRef, fontSize, isReady };
}
