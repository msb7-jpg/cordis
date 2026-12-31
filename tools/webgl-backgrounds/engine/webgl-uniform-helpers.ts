/**
 * @module tools/webgl-backgrounds/engine/webgl-uniform-helpers
 * @description Tabelas de nomes de uniforms e aplicadores GLSL para os motores `volumetric`, `chromatic-flame` e `organic-gradient`.
 */

import type { ShaderFamily, ShaderPreset } from '../contracts/shader-studio-contracts';

/** Nomes de uniforms esperados por cada família de shader GLSL. */
export const FAMILY_UNIFORMS: Record<ShaderFamily, readonly string[]> = {
  volumetric: [
    'u_res',
    'u_time',
    'u_mode',
    'u_c1',
    'u_c2',
    'u_c3',
    'u_fog',
    'u_cascade',
    'u_intensity',
    'u_dots',
    'u_dir',
    'u_scrim',
  ],
  'chromatic-flame': [
    'u_resolution',
    'u_time',
    'u_riseSpeed',
    'u_turbulence',
    'u_textureDetail',
    'u_silkiness',
    'u_wind',
    'u_sway',
    'u_flicker',
    'u_spread',
    'u_height',
    'u_floorY',
    'u_density',
    'u_coreHeat',
    'u_floorReflect',
    'u_colBase',
    'u_colVeil',
    'u_colMid',
    'u_colTip',
    'u_colorShift',
    'u_saturation',
    'u_bloom',
    'u_exposure',
    'u_contrast',
    'u_sparkDensity',
    'u_sparkSpeed',
    'u_bokehAmount',
  ],
  'organic-gradient': [
    'u_resolution',
    'u_time',
    'u_mode',
    'u_colorPrimary',
    'u_colorSecondary',
    'u_colorBase',
    'u_fog',
    'u_intensity',
    'u_scrim',
    'u_dots',
  ],
};

type UniformMap = Record<string, WebGLUniformLocation | null>;

const DEFAULT_FLAME = {
  riseSpeed: 0.62,
  turbulence: 0.85,
  textureDetail: 0.88,
  silkiness: 0.72,
  wind: 0.02,
  sway: 0.48,
  flicker: 0.22,
  spread: 0.16,
  height: 0.72,
  floorY: 0.28,
  density: 1.06,
  coreHeat: 0.98,
  floorReflect: 1.02,
  colTip: [1.0, 0.494, 0.094] as [number, number, number],
  colorShift: 0.5,
  saturation: 1.22,
  bloom: 0.78,
  exposure: 1.1,
  contrast: 1.07,
  sparkDensity: 0.62,
  sparkSpeed: 0.34,
  bokehAmount: 0.85,
};

function setFloats(ctx: WebGLRenderingContext, uniforms: UniformMap, entries: ReadonlyArray<[string, number]>): void {
  for (const [name, value] of entries) {
    ctx.uniform1f(uniforms[name] ?? null, value);
  }
}

function setVec3s(
  ctx: WebGLRenderingContext,
  uniforms: UniformMap,
  entries: ReadonlyArray<[string, readonly [number, number, number]]>,
): void {
  for (const [name, value] of entries) {
    ctx.uniform3fv(uniforms[name] ?? null, value);
  }
}

/**
 * Envia uniforms do motor volumétrico fiel ao original.
 *
 * @param ctx - Contexto WebGL ativo.
 * @param uniforms - Mapa de localizações de uniforms.
 * @param width - Largura do viewport em pixels.
 * @param height - Altura do viewport em pixels.
 * @param preset - Preset ativo.
 * @param shaderTime - Tempo acumulado escalonado.
 */
export function applyVolumetricUniforms(
  ctx: WebGLRenderingContext,
  uniforms: UniformMap,
  width: number,
  height: number,
  preset: ShaderPreset,
  shaderTime: number,
): void {
  ctx.uniform2f(uniforms.u_res ?? null, width, height);
  ctx.uniform1i(uniforms.u_mode ?? null, preset.mode);
  setVec3s(ctx, uniforms, [
    ['u_c1', preset.colorPrimary],
    ['u_c2', preset.colorSecondary],
    ['u_c3', preset.colorBase],
  ]);
  setFloats(ctx, uniforms, [
    ['u_time', shaderTime],
    ['u_fog', preset.fog],
    ['u_cascade', preset.cascade],
    ['u_intensity', preset.intensity],
    ['u_dots', preset.dotsEnabled ? preset.dotStrength || 1.0 : 0.0],
    ['u_dir', preset.direction],
    ['u_scrim', preset.scrimPercent / 100],
  ]);
}

/**
 * Envia uniforms da chama cromática 3D-simplex fiel ao original.
 *
 * @param ctx - Contexto WebGL ativo.
 * @param uniforms - Mapa de localizações de uniforms.
 * @param width - Largura do viewport em pixels.
 * @param height - Altura do viewport em pixels.
 * @param preset - Preset ativo.
 * @param shaderTime - Tempo acumulado escalonado.
 */
export function applyFlameUniforms(
  ctx: WebGLRenderingContext,
  uniforms: UniformMap,
  width: number,
  height: number,
  preset: ShaderPreset,
  shaderTime: number,
): void {
  const flame = preset.flame ?? DEFAULT_FLAME;
  ctx.uniform2f(uniforms.u_resolution ?? null, width, height);
  setVec3s(ctx, uniforms, [
    ['u_colBase', preset.colorPrimary],
    ['u_colVeil', preset.colorSecondary],
    ['u_colMid', preset.colorBase],
    ['u_colTip', flame.colTip],
  ]);
  setFloats(ctx, uniforms, [
    ['u_time', shaderTime],
    ['u_riseSpeed', flame.riseSpeed],
    ['u_turbulence', flame.turbulence],
    ['u_textureDetail', flame.textureDetail],
    ['u_silkiness', flame.silkiness],
    ['u_wind', flame.wind],
    ['u_sway', flame.sway],
    ['u_flicker', flame.flicker],
    ['u_spread', flame.spread],
    ['u_height', flame.height],
    ['u_floorY', flame.floorY],
    ['u_density', flame.density],
    ['u_coreHeat', flame.coreHeat],
    ['u_floorReflect', flame.floorReflect],
    ['u_colorShift', flame.colorShift],
    ['u_saturation', flame.saturation],
    ['u_bloom', flame.bloom],
    ['u_exposure', flame.exposure],
    ['u_contrast', flame.contrast],
    ['u_sparkDensity', flame.sparkDensity],
    ['u_sparkSpeed', flame.sparkSpeed],
    ['u_bokehAmount', flame.bokehAmount],
  ]);
}

/**
 * Envia uniforms do gradiente orgânico em malha.
 *
 * @param ctx - Contexto WebGL ativo.
 * @param uniforms - Mapa de localizações de uniforms.
 * @param width - Largura do viewport em pixels.
 * @param height - Altura do viewport em pixels.
 * @param preset - Preset ativo.
 * @param shaderTime - Tempo acumulado escalonado.
 */
export function applyOrganicUniforms(
  ctx: WebGLRenderingContext,
  uniforms: UniformMap,
  width: number,
  height: number,
  preset: ShaderPreset,
  shaderTime: number,
): void {
  ctx.uniform2f(uniforms.u_resolution ?? null, width, height);
  ctx.uniform1i(uniforms.u_mode ?? null, preset.mode);
  setVec3s(ctx, uniforms, [
    ['u_colorPrimary', preset.colorPrimary],
    ['u_colorSecondary', preset.colorSecondary],
    ['u_colorBase', preset.colorBase],
  ]);
  setFloats(ctx, uniforms, [
    ['u_time', shaderTime],
    ['u_fog', preset.fog],
    ['u_intensity', preset.intensity],
    ['u_scrim', preset.scrimPercent / 100],
    ['u_dots', preset.dotsEnabled ? 1.0 : 0.0],
  ]);
}
