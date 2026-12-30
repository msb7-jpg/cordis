/**
 * @module slices/shader-studio/ui/hooks/useShaderThumbnails
 * @description Hook que gera em cache uma única vez as miniaturas estáticas WebGL dos presets do Estúdio.
 */

import { useEffect } from 'react';
import { useSignal } from '@preact/signals-react';
import { ensureShaderThumbnails, getCachedShaderThumbnails } from '../engine/shader-thumbnail-cache';

/**
 * Carrega e retorna o mapa `preset.id -> dataURL` com as miniaturas estáticas reais dos shaders.
 *
 * @returns Mapa reativo de URLs de miniatura indexadas por ID do preset.
 */
export function useShaderThumbnails(): Record<string, string> {
  const thumbnails = useSignal<Record<string, string>>(getCachedShaderThumbnails());

  useEffect(() => {
    const timer = window.setTimeout(() => {
      thumbnails.value = ensureShaderThumbnails();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [thumbnails]);

  return thumbnails.value;
}
