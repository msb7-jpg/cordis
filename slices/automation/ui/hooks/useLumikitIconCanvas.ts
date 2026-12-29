/**
 * @module slices/automation/ui/hooks/useLumikitIconCanvas
 * @description Hook de efeito DOM para renderizar um ícone bitmap 32×32 RLE do Lumikit SHOW em `<canvas>`.
 */

import { useEffect, useRef, type RefObject } from 'react';
import {
  LUMIKIT_ICON_SIZE,
  buildLumikitIconRgba,
  decodeLumikitIconRle,
  hasLumikitIconPixels,
} from '../utils/lumikit-icon-decoder';

/**
 * Desenha um ícone RLE do Lumikit no canvas referenciado quando há pixels visíveis.
 *
 * @param iconRle - Payload RLE retornado por `edmx_get_icons`.
 * @returns Referência do canvas e flag indicando se o ícone possui pixels visíveis.
 */
export function useLumikitIconCanvas(iconRle?: string): {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  hasPixels: boolean;
} {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const decodedPixels = iconRle ? decodeLumikitIconRle(iconRle) : '';
  const hasPixels = hasLumikitIconPixels(decodedPixels);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !hasPixels) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    const rgba = buildLumikitIconRgba(decodedPixels);
    const imageData = context.createImageData(LUMIKIT_ICON_SIZE, LUMIKIT_ICON_SIZE);
    imageData.data.set(rgba);
    context.putImageData(imageData, 0, 0);
  }, [decodedPixels, hasPixels]);

  return { canvasRef, hasPixels };
}
