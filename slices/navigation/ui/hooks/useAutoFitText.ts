/**
 * @module slices/navigation/ui/hooks/useAutoFitText
 * @description Hook de alta performance para redimensionamento e auto-fit dinâmico de fontes no telão.
 */

import { useLayoutEffect, type RefObject } from 'react';
import { useSignal } from '@preact/signals-react';
import {
  buildAutoFitCacheKey,
  computeOptimalFontSize,
  readAutoFitCache,
  readInnerGeometry,
  writeAutoFitCache,
  type AutoFitSpec,
  type MeasureGeometry,
} from '../utils/auto-fit-measure';

/**
 * Opções de configuração para o cálculo automático de tamanho de fonte no telão.
 */
interface UseAutoFitTextOptions {
  containerRef: RefObject<HTMLElement | null>;
  content: string[];
  minFontSize?: number;
  maxFontSize?: number;
  lineHeightMultiplier?: number;
  letterSpacing?: string;
  paragraphGapPx?: number;
  reservedVerticalPx?: number;
  /** Família tipográfica ativa; alterações disparam recálculo do tamanho ótimo. */
  fontFamily?: string;
}

const LINE_DELIMITER = '\u0000';

/**
 * Calcula o tamanho de fonte ideal de forma responsiva para evitar overflow e flickering no projetor.
 *
 * @param options - Parâmetros com referências de container, conteúdo e limites de fonte.
 * @returns Tamanho de fonte em pixels e booleano indicando se o layout está pronto para exibição.
 */
export function useAutoFitText(options: UseAutoFitTextOptions): { fontSize: number; isReady: boolean } {
  const {
    containerRef,
    content,
    minFontSize = 24,
    maxFontSize = 96,
    lineHeightMultiplier = 1.35,
    letterSpacing = 'normal',
    paragraphGapPx = 8,
    reservedVerticalPx = 0,
    fontFamily,
  } = options;

  const contentKey = content.join(LINE_DELIMITER);
  const lastGeometry = useSignal<MeasureGeometry | null>(null);
  const measuredKey = useSignal<string | null>(null);
  const fontSize = useSignal<number>(maxFontSize);
  const isReady = useSignal<boolean>(content.length === 0);

  const spec: AutoFitSpec = {
    contentKey,
    minFontSize,
    maxFontSize,
    lineHeightMultiplier,
    letterSpacing,
    paragraphGapPx,
  };

  let resolvedFontSize = fontSize.value;
  let resolvedReady = isReady.value;

  if (content.length === 0) {
    resolvedFontSize = maxFontSize;
    resolvedReady = true;
  } else if (lastGeometry.value && lastGeometry.value.innerWidth > 0) {
    const cached = readAutoFitCache(buildAutoFitCacheKey(lastGeometry.value, spec));
    if (cached !== undefined) {
      resolvedFontSize = cached;
      resolvedReady = true;
    } else if (measuredKey.value !== contentKey) {
      resolvedReady = false;
    }
  }

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container || contentKey.length === 0) {
      fontSize.value = maxFontSize;
      isReady.value = true;
      measuredKey.value = contentKey;
      return;
    }

    const lines = contentKey.split(LINE_DELIMITER);
    const activeSpec: AutoFitSpec = {
      contentKey,
      minFontSize,
      maxFontSize,
      lineHeightMultiplier,
      letterSpacing,
      paragraphGapPx,
    };

    const calculateFit = () => {
      const geometry = readInnerGeometry(container, reservedVerticalPx);
      if (geometry.innerWidth <= 0 || geometry.innerHeight <= 0) return;

      lastGeometry.value = geometry;
      const cacheKey = buildAutoFitCacheKey(geometry, activeSpec);
      const cached = readAutoFitCache(cacheKey);
      if (cached !== undefined) {
        fontSize.value = cached;
        isReady.value = true;
        measuredKey.value = contentKey;
        return;
      }

      const optimal = computeOptimalFontSize(geometry, lines, activeSpec);
      writeAutoFitCache(cacheKey, optimal);
      fontSize.value = optimal;
      isReady.value = true;
      measuredKey.value = contentKey;
    };

    calculateFit();

    const observer = new ResizeObserver(() => {
      calculateFit();
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
    };
  }, [
    containerRef,
    contentKey,
    minFontSize,
    maxFontSize,
    lineHeightMultiplier,
    letterSpacing,
    paragraphGapPx,
    reservedVerticalPx,
    fontFamily,
    fontSize,
    isReady,
    lastGeometry,
    measuredKey,
  ]);

  return { fontSize: resolvedFontSize, isReady: resolvedReady };
}
