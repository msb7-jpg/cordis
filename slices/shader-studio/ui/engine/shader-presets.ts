/**
 * @module slices/shader-studio/ui/engine/shader-presets
 * @description Catálogo unificado de presets do Estúdio de Fundos e utilitários de conversão RGB/HEX.
 */

import type { ShaderPreset } from '../../contracts/shader-studio-contracts';
import { FLAME_PRESETS } from './flame-presets';
import { VOLUMETRIC_PRESETS } from './volumetric-presets';

const EXTRA_PRESETS: readonly ShaderPreset[] = [
  {
    id: 'easter-sunrise',
    name: 'Alvorada de Páscoa',
    family: 'volumetric',
    mode: 5,
    colorPrimary: [0.94, 0.54, 0.14],
    colorSecondary: [1.0, 0.88, 0.54],
    colorBase: [0.018, 0.02, 0.036],
    speed: 0.38,
    fog: 0.6,
    cascade: 1.1,
    intensity: 0.95,
    direction: -1,
    scrimPercent: 10,
    dotsEnabled: false,
    dotStrength: 0,
  },
  {
    id: 'mesh-sanctuary',
    name: 'Gradiente Santuário',
    family: 'organic-gradient',
    mode: 0,
    colorPrimary: [0.18, 0.42, 0.82],
    colorSecondary: [0.56, 0.3, 0.72],
    colorBase: [0.04, 0.05, 0.1],
    speed: 0.4,
    fog: 0.45,
    cascade: 1.0,
    intensity: 1.0,
    direction: 1,
    scrimPercent: 18,
    dotsEnabled: false,
    dotStrength: 0,
  },
];

/** Todos os presets fiéis aos motores `chromatic-flame`, `volumetric` e `organic-gradient`. */
export const SHADER_PRESETS: readonly ShaderPreset[] = [...FLAME_PRESETS, ...VOLUMETRIC_PRESETS, ...EXTRA_PRESETS];

/**
 * Converte RGB normalizado `[0..1]` para string hexadecimal `#rrggbb`.
 *
 * @param rgb - Tupla RGB normalizada entre `0` e `1`.
 * @returns Cor hexadecimal no formato `#rrggbb`.
 */
export function normalizedRgbToHex(rgb: readonly [number, number, number]): string {
  const toByte = (val: number) =>
    Math.max(0, Math.min(255, Math.round(val * 255)))
      .toString(16)
      .padStart(2, '0');
  return `#${toByte(rgb[0])}${toByte(rgb[1])}${toByte(rgb[2])}`;
}

/**
 * Converte string hexadecimal `#rrggbb` para RGB normalizado `[0..1]`.
 *
 * @param hex - Cor hexadecimal no formato `#rrggbb`.
 * @returns Tupla RGB normalizada entre `0` e `1`.
 */
export function hexToNormalizedRgb(hex: string): [number, number, number] {
  const cleaned = hex.replace('#', '');
  if (cleaned.length !== 6) return [0.5, 0.5, 0.5];
  const rVal = Number.parseInt(cleaned.slice(0, 2), 16) / 255;
  const gVal = Number.parseInt(cleaned.slice(2, 4), 16) / 255;
  const bVal = Number.parseInt(cleaned.slice(4, 6), 16) / 255;
  return [rVal, gVal, bVal];
}
