/**
 * @module slices/navigation/ui/hooks/useAutoFitText
 * @description Hook de alta performance para redimensionamento e auto-fit dinâmico de fontes no telão.
 *
 * ## Responsabilidades:
 * - Calcular em tempo real o fontSize ideal para preencher a tela de projeção sem corte ou estouro.
 * - Utilizar medição rápida via busca binária baseada na altura e largura disponíveis do container.
 * - Conectar-se com ResizeObserver para reagir a alterações na resolução do monitor HDMI.
 */

import { useLayoutEffect, type RefObject } from 'react';
import { useSignal } from '@preact/signals-react';

/**
 * Opções de configuração para o cálculo automático de tamanho de fonte no telão.
 */
interface UseAutoFitTextOptions {
  containerRef: RefObject<HTMLElement | null>;
  content: string[];
  minFontSize?: number;
  maxFontSize?: number;
  lineHeightMultiplier?: number;
}

/**
 * Calcula o tamanho de fonte ideal de forma responsiva para evitar overflow no projetor.
 *
 * @param options - Parâmetros com referências de container, conteúdo e limites de fonte.
 * @returns Tamanho de fonte em pixels e booleano de pronto.
 */
export function useAutoFitText(options: UseAutoFitTextOptions): { fontSize: number; isReady: boolean } {
  const { containerRef, content, minFontSize = 24, maxFontSize = 96, lineHeightMultiplier = 1.35 } = options;
  const fontSize = useSignal<number>(maxFontSize);
  const isReady = useSignal<boolean>(false);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container || content.length === 0) {
      fontSize.value = maxFontSize;
      isReady.value = true;
      return;
    }

    const calculateFit = () => {
      const containerWidth = container.clientWidth;
      const containerHeight = container.clientHeight;

      if (containerWidth <= 0 || containerHeight <= 0) return;

      let low = minFontSize;
      let high = maxFontSize;
      let optimal = minFontSize;

      const measureElement = document.createElement('div');
      measureElement.style.position = 'absolute';
      measureElement.style.visibility = 'hidden';
      measureElement.style.pointerEvents = 'none';
      measureElement.style.width = `${containerWidth}px`;
      measureElement.style.whiteSpace = 'pre-wrap';
      measureElement.style.wordBreak = 'break-word';
      measureElement.style.lineHeight = String(lineHeightMultiplier);
      measureElement.style.fontFamily = window.getComputedStyle(container).fontFamily;
      measureElement.style.fontWeight = '700';
      measureElement.innerText = content.join('\n');

      document.body.appendChild(measureElement);

      while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        measureElement.style.fontSize = `${mid}px`;

        const textHeight = measureElement.offsetHeight;
        const textWidth = measureElement.scrollWidth;

        if (textHeight <= containerHeight && textWidth <= containerWidth) {
          optimal = mid;
          low = mid + 1;
        } else {
          high = mid - 1;
        }
      }

      document.body.removeChild(measureElement);

      fontSize.value = optimal;
      isReady.value = true;
    };

    calculateFit();

    const observer = new ResizeObserver(() => {
      calculateFit();
    });

    observer.observe(container);

    return () => {
      observer.disconnect();
    };
  }, [containerRef, content, minFontSize, maxFontSize, lineHeightMultiplier, fontSize, isReady]);

  return { fontSize: fontSize.value, isReady: isReady.value };
}
