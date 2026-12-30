/**
 * @module slices/shader-studio/ui/engine/shader-thumbnail-cache
 * @description Gera e mantém em cache miniaturas estáticas `16:9` renderizadas via WebGL offscreen único (sem manter contextos extras vivos).
 */

import type { ShaderPreset } from '../../contracts/shader-studio-contracts';
import { SHADER_PRESETS } from './shader-presets';
import { WebGlShaderEngine } from './webgl-shader-engine';

const THUMB_WIDTH = 256;
const THUMB_HEIGHT = 144;
const HERO_TIME_BY_FAMILY = {
  'chromatic-flame': 4.8,
  volumetric: 6.2,
  'organic-gradient': 5.0,
} as const;

const thumbnailCache = new Map<string, string>();

/**
 * Retorna as miniaturas já cacheadas em memória (indexadas por `preset.id`).
 *
 * @returns Cópia rasa do cache atual de miniaturas.
 */
export function getCachedShaderThumbnails(): Record<string, string> {
  return Object.fromEntries(thumbnailCache.entries());
}

/**
 * Renderiza uma única miniatura estática para cada preset ausente no cache usando um único contexto WebGL offscreen descartável.
 *
 * @param presets - Lista de presets a capturar (padrão: `SHADER_PRESETS`).
 * @returns Mapa `preset.id -> dataURL` com todas as miniaturas geradas.
 */
export function ensureShaderThumbnails(presets: readonly ShaderPreset[] = SHADER_PRESETS): Record<string, string> {
  const missing = presets.filter(preset => !thumbnailCache.has(preset.id));
  if (missing.length === 0 || typeof document === 'undefined') {
    return getCachedShaderThumbnails();
  }

  const canvas = document.createElement('canvas');
  canvas.width = THUMB_WIDTH;
  canvas.height = THUMB_HEIGHT;

  let engine: WebGlShaderEngine | null = null;
  try {
    engine = new WebGlShaderEngine(canvas);
    for (const preset of missing) {
      const sampleTime = HERO_TIME_BY_FAMILY[preset.family];
      engine.renderFrame(preset, sampleTime);
      thumbnailCache.set(preset.id, canvas.toDataURL('image/jpeg', 0.86));
    }
  } catch {
    // WebGL indisponível no ambiente — mantém fallback gradiente CSS silenciosamente
  } finally {
    engine?.dispose();
  }

  return getCachedShaderThumbnails();
}
