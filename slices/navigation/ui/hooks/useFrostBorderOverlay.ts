/**
 * @module slices/navigation/ui/hooks/useFrostBorderOverlay
 * @description Hook de animação procedural em canvas para cristais dendríticos de gelo nas bordas do preview quando a projeção está congelada.
 */

import { useEffect, useRef, type RefObject } from 'react';
import { generateFrostGeometry, type FrostGeometry } from '../utils/frost-crystal-renderer';
import { drawFrostFrame } from '../utils/frost-frame-painter';

const MAX_DPR = 2;
const FREEZE_SPEED = 1.35;
const THAW_SPEED = 1.9;
const MIN_PROGRESS_EPSILON = 0.003;
const BASE_WIDTH = 960;
const BASE_HEIGHT = 540;

interface FrostOverlayRefs {
  containerRef: RefObject<HTMLDivElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
}

/**
 * Controla o canvas procedural de borda congelada gerando o padrão uma única vez e
 * apenas escalando o contexto em resizes (sem recalcular pontos ou piscar).
 *
 * @param isFrozen - Indica se o quadro de projeção está congelado.
 * @returns Referências DOM do container e do canvas para montagem no componente overlay.
 */
export function useFrostBorderOverlay(isFrozen: boolean): FrostOverlayRefs {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef<number | null>(null);
  const progressRef = useRef(isFrozen ? 1 : 0);
  const geometryRef = useRef<FrostGeometry | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    if (!geometryRef.current) {
      geometryRef.current = generateFrostGeometry(BASE_WIDTH, BASE_HEIGHT);
    }

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      const ctx = canvas.getContext('2d');
      if (ctx && geometryRef.current) {
        const scaleX = rect.width / BASE_WIDTH;
        const scaleY = rect.height / BASE_HEIGHT;
        ctx.setTransform(dpr * scaleX, 0, 0, dpr * scaleY, 0, 0);
        if (progressRef.current > MIN_PROGRESS_EPSILON) {
          drawFrostFrame(ctx, BASE_WIDTH, BASE_HEIGHT, geometryRef.current, progressRef.current, performance.now());
        }
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d') ?? null;
    if (!ctx) return;

    if (!geometryRef.current) {
      geometryRef.current = generateFrostGeometry(BASE_WIDTH, BASE_HEIGHT);
    }
    const geometry = geometryRef.current;

    const reducedMotion =
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false) ||
      document.documentElement.dataset.reduceMotion === ('true' as const);
    if (reducedMotion || typeof window.requestAnimationFrame !== 'function') {
      progressRef.current = isFrozen ? 1 : 0;
      drawFrostFrame(ctx, BASE_WIDTH, BASE_HEIGHT, geometry, progressRef.current, 0);
      return;
    }

    const target = isFrozen ? 1 : 0;
    if (!isFrozen && progressRef.current <= MIN_PROGRESS_EPSILON) {
      progressRef.current = 0;
      drawFrostFrame(ctx, BASE_WIDTH, BASE_HEIGHT, geometry, 0, 0);
      return;
    }

    let lastTime = performance.now();
    const tick = (now: number) => {
      const deltaSec = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const speed = isFrozen ? FREEZE_SPEED : THAW_SPEED;

      if (Math.abs(progressRef.current - target) > MIN_PROGRESS_EPSILON) {
        progressRef.current =
          progressRef.current < target
            ? Math.min(1, progressRef.current + deltaSec * speed)
            : Math.max(0, progressRef.current - deltaSec * speed);
        drawFrostFrame(ctx, BASE_WIDTH, BASE_HEIGHT, geometry, progressRef.current, now);
        frameRef.current = window.requestAnimationFrame(tick);
      } else {
        progressRef.current = target;
        drawFrostFrame(ctx, BASE_WIDTH, BASE_HEIGHT, geometry, progressRef.current, now);
        if (isFrozen) {
          frameRef.current = window.requestAnimationFrame(tick);
        }
      }
    };

    frameRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
    };
  }, [isFrozen]);

  return { containerRef, canvasRef };
}
