/**
 * @module tools/webgl-backgrounds/__tests__/shader-studio.test
 * @description Testes para catálogo de presets, conversão de cores e mapas de uniforms das 3 famílias GLSL.
 */

import { describe, expect, it } from 'bun:test';
import { hexToNormalizedRgb, normalizedRgbToHex, SHADER_PRESETS } from '../engine/shader-presets';
import { FLAME_PRESETS } from '../engine/flame-presets';
import { VOLUMETRIC_PRESETS } from '../engine/volumetric-presets';
import { FAMILY_UNIFORMS } from '../engine/webgl-uniform-helpers';

describe('WebGL Backgrounds presets & color helpers', () => {
  it('contém os 18 presets com IDs únicos e cores normalizadas em [0..1]', () => {
    const ids = new Set(SHADER_PRESETS.map(preset => preset.id));
    expect(SHADER_PRESETS.length).toBe(18);
    expect(ids.size).toBe(18);
    for (const preset of SHADER_PRESETS) {
      for (const channel of [...preset.colorPrimary, ...preset.colorSecondary, ...preset.colorBase]) {
        expect(channel).toBeGreaterThanOrEqual(0);
        expect(channel).toBeLessThanOrEqual(1);
      }
    }
  });

  it('garante que todos os presets de chama incluem parâmetros físicos completos', () => {
    expect(FLAME_PRESETS.length).toBe(5);
    for (const preset of FLAME_PRESETS) {
      expect(preset.family).toBe('chromatic-flame');
      expect(preset.flame).toBeDefined();
      expect(preset.flame?.riseSpeed).toBeGreaterThan(0);
      expect(preset.flame?.density).toBeGreaterThan(0);
    }
  });

  it('mantém uniforms nativos distintos por família', () => {
    expect(VOLUMETRIC_PRESETS.length).toBeGreaterThanOrEqual(11);
    expect(FAMILY_UNIFORMS.volumetric).toContain('u_cascade');
    expect(FAMILY_UNIFORMS.volumetric).toContain('u_scrim');
    expect(FAMILY_UNIFORMS['chromatic-flame']).toContain('u_riseSpeed');
    expect(FAMILY_UNIFORMS['chromatic-flame']).toContain('u_bokehAmount');
    expect(FAMILY_UNIFORMS['organic-gradient']).toContain('u_colorPrimary');
    expect(FAMILY_UNIFORMS['organic-gradient']).toContain('u_scrim');
  });

  it('converte RGB normalizado para HEX e vice-versa (happy + clamping edge)', () => {
    expect(normalizedRgbToHex([0, 0.5, 1])).toBe('#0080ff');
    expect(normalizedRgbToHex([-1, 0, 2])).toBe('#0000ff');
    expect(hexToNormalizedRgb('#ff0080')).toEqual([1, 0, 128 / 255]);
    expect(hexToNormalizedRgb('invalid')).toEqual([0.5, 0.5, 0.5]);
  });
});
